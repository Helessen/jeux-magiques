import { computed, inject, Injectable, signal } from '@angular/core';
import { estPassee, Groupe, trierGroupes } from '../suivi/groupe';
import { avatarLibre, INVITE, Profil, trierProfils } from '../suivi/profil';
import { Suivi } from './suivi';

/** Ce que le parent saisit pour ajouter un enfant. */
export type NouvelEnfant = Pick<Profil, 'prenom' | 'nom' | 'classe'>;

const CLE_ACTIF = 'profil-actif';
const CLE_GROUPE = 'groupe-actif';

export const creerId = (): string => Math.random().toString(36).slice(2);

/** Les enfants qui jouent sur cet appareil, et celui qui joue en ce moment. */
@Injectable({ providedIn: 'root' })
export class Profils {
  private readonly suivi = inject(Suivi);
  private chargement: Promise<void> | null = null;
  private readonly _liste = signal<readonly Profil[]>([]);
  private readonly _groupes = signal<readonly Groupe[]>([]);
  /** Oublié à la fermeture de l'onglet : la fois suivante, on redemande qui joue. */
  private readonly idActif = signal(sessionStorage.getItem(CLE_ACTIF));

  /** Tous les enfants, par ordre alphabétique. */
  readonly liste = this._liste.asReadonly();
  /** Vide si les enfants ne sont pas séparés en groupes. */
  readonly groupes = this._groupes.asReadonly();

  /** Gardé d'une fois sur l'autre, contrairement à l'enfant : une classe joue toute l'année. */
  private readonly idGroupe = signal(localStorage.getItem(CLE_GROUPE));
  /** Le groupe qui joue : jamais un groupe vide si un autre a des enfants. */
  readonly groupeActif = computed<Groupe | undefined>(() => {
    const groupes = this._groupes();
    const remplis = groupes.filter((g) => this.enfantsDe(g).length > 0);
    return remplis.find((g) => g.id === this.idGroupe()) ?? remplis.at(-1) ?? groupes.at(-1);
  });
  /** Les enfants proposés dans « Qui joue ? ». */
  readonly joueurs = computed(() => this.enfantsDe(this.groupeActif()));
  /** Null s'il faut demander qui joue. Un enfant seul est choisi d'office. */
  readonly actif = computed(() => {
    const liste = this.joueurs();
    if (liste.length === 1) return liste[0];
    return liste.find((p) => p.id === this.idActif()) ?? null;
  });

  charger(): Promise<void> {
    this.chargement ??= this.relire().catch((erreur) => {
      console.error('Profils illisibles : les résultats ne seront pas gardés', erreur);
      this._liste.set([INVITE]);
    });
    return this.chargement;
  }

  /** Après un import, qui écrit directement dans la base. */
  async relire(): Promise<void> {
    const [profils, groupes] = await Promise.all([
      this.suivi.lireProfils(),
      this.suivi.lireGroupes(),
    ]);
    this._liste.set(trierProfils(profils));
    this._groupes.set(trierGroupes(groupes));
  }

  choisir(id: string): void {
    this.idActif.set(id);
    sessionStorage.setItem(CLE_ACTIF, id);
  }

  /** Les enfants d'un groupe, ou tous les enfants sans groupe précisé. */
  enfantsDe(groupe: Groupe | undefined): readonly Profil[] {
    return groupe ? this._liste().filter((p) => p.groupe === groupe.id) : this._liste();
  }

  choisirGroupe(id: string): void {
    this.idGroupe.set(id);
    localStorage.setItem(CLE_GROUPE, id);
  }

  async ajouter({ prenom, nom, classe }: NouvelEnfant, groupe?: Groupe): Promise<Profil> {
    const profil: Profil = {
      id: creerId(),
      prenom,
      emoji: avatarLibre(this.enfantsDe(groupe)),
      ...(nom && { nom }),
      ...(groupe && { groupe: groupe.id }),
      ...(classe && { classe }),
    };
    await this.suivi.ajouterProfil(profil);
    this._liste.update((liste) => trierProfils([...liste, profil]));
    return profil;
  }

  async ajouterGroupe(nom: string, expiration?: string): Promise<Groupe> {
    // Le groupe qui jouait continue : le nouveau est peut-être préparé pour l'année suivante
    const actuel = this.groupeActif();
    const groupe: Groupe = { id: creerId(), nom, ...(expiration && { expiration }) };
    await this.suivi.ajouterGroupe(groupe);
    if (actuel) this.choisirGroupe(actuel.id);
    else this._liste.update((liste) => liste.map((p) => ({ ...p, groupe: groupe.id })));
    this._groupes.update((groupes) => trierGroupes([...groupes, groupe]));
    return groupe;
  }

  async modifierGroupe(groupe: Groupe): Promise<void> {
    await this.suivi.modifierGroupe(groupe);
    this._groupes.update((groupes) =>
      trierGroupes(groupes.map((g) => (g.id === groupe.id ? groupe : g))),
    );
  }

  /** Avec ses enfants. S'il était seul, les enfants sont gardés sans groupe. */
  async supprimerGroupe(id: string): Promise<void> {
    await this.suivi.supprimerGroupe(id);
    if (this._groupes().length > 1) {
      this._liste.update((liste) => liste.filter((p) => p.groupe !== id));
    } else {
      this._liste.update((liste) => liste.map(({ groupe: _, ...profil }) => profil));
    }
    this._groupes.update((groupes) => groupes.filter((g) => g.id !== id));
  }

  /** Efface les groupes dont la date est passée, et dit lesquels, avec leur nombre d'enfants. */
  async effacerGroupesPasses(maintenant: Date): Promise<{ nom: string; enfants: number }[]> {
    const effaces = [];
    for (const groupe of this._groupes()) {
      if (!groupe.expiration || !estPassee(groupe.expiration, maintenant)) continue;
      const enfants = this.enfantsDe(groupe).length;
      await this.suivi.effacerGroupe(groupe.id);
      this._liste.update((liste) => liste.filter((p) => p.groupe !== groupe.id));
      this._groupes.update((groupes) => groupes.filter((g) => g.id !== groupe.id));
      effaces.push({ nom: groupe.nom, enfants });
    }
    return effaces;
  }

  async modifier(profil: Profil): Promise<void> {
    await this.suivi.modifierProfil(profil);
    this._liste.update((liste) =>
      trierProfils(liste.map((p) => (p.id === profil.id ? profil : p))),
    );
  }

  async supprimer(id: string): Promise<void> {
    await this.suivi.supprimerProfil(id);
    this._liste.update((liste) => liste.filter((p) => p.id !== id));
  }
}
