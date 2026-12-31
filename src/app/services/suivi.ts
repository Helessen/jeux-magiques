import { Injectable } from '@angular/core';
import { DBSchema, IDBPDatabase, openDB } from 'idb';
import { SauvegardeChateau } from '../chateau/histoire';
import { Groupe } from '../suivi/groupe';
import { Note } from '../suivi/note';
import { Planning, PLANNING_VIDE } from '../suivi/planning';
import { Reperes, REPERES_DE_BASE } from '../suivi/seuils';
import { Profil } from '../suivi/profil';
import { Ajouts } from '../suivi/sauvegarde';
import { Seance } from '../suivi/seance';

interface Schema extends DBSchema {
  seances: { key: number; value: Seance; indexes: { profil: string } };
  reglages: { key: string; value: Planning | Reperes | SauvegardeChateau | string };
  profils: { key: string; value: Profil };
  groupes: { key: string; value: Groupe };
  notes: { key: string; value: Note; indexes: { profil: string } };
}

/** Le planning unique, enregistré avant l'arrivée des profils. */
const ANCIEN_PLANNING = 'planning';
const REPERES = 'reperes';
const ANNONCE_LUE = 'annonce-reperes';
/** Tout ce qui contient les données d'un enfant ou d'un groupe. */
const MAGASINS = ['profils', 'seances', 'reglages', 'groupes', 'notes'] as const;
const clePlanning = (profil: string) => `planning-${profil}`;
const cleChateau = (profil: string) => `chateau-${profil}`;

/**
 * Garde les profils, leurs résultats, leurs plannings et leurs notes sur l'appareil (IndexedDB).
 * Rien n'est envoyé sur Internet.
 */
@Injectable({ providedIn: 'root' })
export class Suivi {
  private base: Promise<IDBPDatabase<Schema>> | null = null;

  async enregistrer(seance: Seance): Promise<void> {
    await (await this.ouvrir()).put('seances', seance);
  }

  /** De la plus ancienne à la plus récente : celles d'un enfant, ou de tous. */
  async lireSeances(profil?: string): Promise<Seance[]> {
    const base = await this.ouvrir();
    return profil === undefined
      ? base.getAll('seances')
      : base.getAllFromIndex('seances', 'profil', profil);
  }

  async lireProfils(): Promise<Profil[]> {
    return (await this.ouvrir()).getAll('profils');
  }

  /** Le tout premier profil reçoit les parties et le planning d'avant l'arrivée des profils. */
  async ajouterProfil(profil: Profil): Promise<void> {
    const base = await this.ouvrir();
    // Une transaction : tout est enregistré, ou rien ne l'est
    const tx = base.transaction(['profils', 'seances', 'reglages'], 'readwrite');
    const [profils, seances, reglages] = [
      tx.objectStore('profils'),
      tx.objectStore('seances'),
      tx.objectStore('reglages'),
    ];
    if ((await profils.count()) === 0) {
      for (const seance of await seances.getAll()) {
        if (seance.profil === undefined) await seances.put({ ...seance, profil: profil.id });
      }
      const planning = await reglages.get(ANCIEN_PLANNING);
      if (planning) {
        await reglages.put(planning, clePlanning(profil.id));
        await reglages.delete(ANCIEN_PLANNING);
      }
    }
    await profils.put(profil);
    await tx.done;
  }

  async modifierProfil(profil: Profil): Promise<void> {
    await (await this.ouvrir()).put('profils', profil);
  }

  /** Supprime aussi les résultats, le planning et les notes de l'enfant. */
  async supprimerProfil(id: string): Promise<void> {
    await this.supprimer([id]);
  }

  async lireGroupes(): Promise<Groupe[]> {
    return (await this.ouvrir()).getAll('groupes');
  }

  /** Le tout premier groupe reçoit les enfants déjà créés. */
  async ajouterGroupe(groupe: Groupe): Promise<void> {
    const tx = (await this.ouvrir()).transaction(['groupes', 'profils'], 'readwrite');
    const [groupes, profils] = [tx.objectStore('groupes'), tx.objectStore('profils')];
    if ((await groupes.count()) === 0) {
      for (const profil of await profils.getAll()) {
        await profils.put({ ...profil, groupe: groupe.id });
      }
    }
    await groupes.put(groupe);
    await tx.done;
  }

  async modifierGroupe(groupe: Groupe): Promise<void> {
    await (await this.ouvrir()).put('groupes', groupe);
  }

  /** Supprime le groupe avec ses enfants. S'il était seul, les enfants sont gardés sans groupe. */
  async supprimerGroupe(id: string): Promise<void> {
    const base = await this.ouvrir();
    const enfants = (await base.getAll('profils')).filter((p) => p.groupe === id);
    if ((await base.count('groupes')) > 1) {
      await this.supprimer(
        enfants.map((p) => p.id),
        id,
      );
      return;
    }
    const tx = base.transaction(['groupes', 'profils'], 'readwrite');
    for (const { groupe: _, ...profil } of enfants) await tx.objectStore('profils').put(profil);
    await tx.objectStore('groupes').delete(id);
    await tx.done;
  }

  /** Supprime toujours le groupe avec ses enfants : sa date est passée, rien ne doit rester. */
  async effacerGroupe(id: string): Promise<void> {
    const enfants = (await this.lireProfils()).filter((p) => p.groupe === id);
    await this.supprimer(
      enfants.map((p) => p.id),
      id,
    );
  }

  /** Écrit tout le contenu d'un fichier importé, ou rien si un problème survient. */
  async importer({ groupes, profils, plannings, chateaux, seances, notes }: Ajouts): Promise<void> {
    const base = await this.ouvrir();
    const tx = base.transaction(MAGASINS, 'readwrite');
    await Promise.all([
      ...groupes.map((g) => tx.objectStore('groupes').put(g)),
      ...profils.map((p) => tx.objectStore('profils').put(p)),
      ...[...plannings].map(([id, p]) => tx.objectStore('reglages').put(p, clePlanning(id))),
      ...[...chateaux].map(([id, c]) => tx.objectStore('reglages').put(c, cleChateau(id))),
      ...seances.map((s) => tx.objectStore('seances').put(s)),
      ...notes.map((n) => tx.objectStore('notes').put(n)),
      tx.done,
    ]);
  }

  async lirePlanning(profil: string): Promise<Planning> {
    const planning = await (await this.ouvrir()).get('reglages', clePlanning(profil));
    return (planning as Planning | undefined) ?? PLANNING_VIDE;
  }

  async enregistrerPlanning(profil: string, planning: Planning): Promise<void> {
    await (await this.ouvrir()).put('reglages', planning, clePlanning(profil));
  }

  /** L'histoire du château commencée par un enfant, ou null. */
  async lireChateau(profil: string): Promise<SauvegardeChateau | null> {
    const partie = await (await this.ouvrir()).get('reglages', cleChateau(profil));
    return (partie as SauvegardeChateau | undefined) ?? null;
  }

  /** Les histoires de tous les enfants, par enfant. */
  async lireChateaux(): Promise<Map<string, SauvegardeChateau>> {
    const profils = await this.lireProfils();
    const lus = await Promise.all(
      profils.map(async ({ id }) => [id, await this.lireChateau(id)] as const),
    );
    return new Map(lus.flatMap(([id, partie]) => (partie ? [[id, partie] as const] : [])));
  }

  async enregistrerChateau(profil: string, partie: SauvegardeChateau): Promise<void> {
    await (await this.ouvrir()).put('reglages', partie, cleChateau(profil));
  }

  /** Les pourcentages choisis par l'adulte, ou ceux de base. */
  async lireReperes(): Promise<Reperes> {
    const reperes = await (await this.ouvrir()).get('reglages', REPERES);
    return (reperes as Reperes | undefined) ?? REPERES_DE_BASE;
  }

  /** Les valeurs de base ne sont pas enregistrées : elles pourront évoluer avec l'application. */
  async enregistrerReperes(reperes: Reperes): Promise<void> {
    const base = await this.ouvrir();
    if (reperes === REPERES_DE_BASE) await base.delete('reglages', REPERES);
    else await base.put('reglages', reperes, REPERES);
  }

  /** Le dernier changement de repères que l'adulte a lu, ou null. */
  async lireAnnonceLue(): Promise<string | null> {
    const id = await (await this.ouvrir()).get('reglages', ANNONCE_LUE);
    return (id as string | undefined) ?? null;
  }

  async enregistrerAnnonceLue(id: string): Promise<void> {
    await (await this.ouvrir()).put('reglages', id, ANNONCE_LUE);
  }

  /** Les notes d'un enfant, ou de tous. */
  async lireNotes(profil?: string): Promise<Note[]> {
    const base = await this.ouvrir();
    return profil === undefined
      ? base.getAll('notes')
      : base.getAllFromIndex('notes', 'profil', profil);
  }

  /** Ajoute la note, ou remplace celle qui a le même identifiant. */
  async enregistrerNote(note: Note): Promise<void> {
    await (await this.ouvrir()).put('notes', note);
  }

  async supprimerNote(id: string): Promise<void> {
    await (await this.ouvrir()).delete('notes', id);
  }

  /** Tout est supprimé, ou rien ne l'est. */
  private async supprimer(profils: readonly string[], groupe?: string): Promise<void> {
    const base = await this.ouvrir();
    const tx = base.transaction(MAGASINS, 'readwrite');
    const seances = tx.objectStore('seances');
    const notes = tx.objectStore('notes');
    for (const id of profils) {
      for (const debut of await seances.index('profil').getAllKeys(id)) await seances.delete(debut);
      for (const note of await notes.index('profil').getAllKeys(id)) await notes.delete(note);
      await tx.objectStore('reglages').delete(clePlanning(id));
      await tx.objectStore('reglages').delete(cleChateau(id));
      await tx.objectStore('profils').delete(id);
    }
    if (groupe) await tx.objectStore('groupes').delete(groupe);
    await tx.done;
  }

  private ouvrir(): Promise<IDBPDatabase<Schema>> {
    if (!this.base) {
      this.base = openDB<Schema>('jeux-magiques', 4, {
        // Chaque étape complète la précédente : les données déjà enregistrées sont conservées
        upgrade(base, ancienneVersion, _, tx) {
          if (ancienneVersion < 1) {
            base.createObjectStore('seances', { keyPath: 'debut' });
            base.createObjectStore('reglages');
          }
          if (ancienneVersion < 2) {
            base.createObjectStore('profils', { keyPath: 'id' });
            tx.objectStore('seances').createIndex('profil', 'profil');
          }
          if (ancienneVersion < 3) base.createObjectStore('groupes', { keyPath: 'id' });
          if (ancienneVersion < 4) {
            base.createObjectStore('notes', { keyPath: 'id' }).createIndex('profil', 'profil');
          }
        },
        // Un autre onglet a une version plus récente de l'application : il attend cette fermeture
        blocking: (_, __, evenement) => {
          (evenement.target as IDBDatabase).close();
          this.base = null;
        },
      });
      // Demande au navigateur de ne pas effacer ces données pour gagner de la place
      navigator.storage?.persist?.().catch(() => undefined);
    }
    return this.base;
  }
}
