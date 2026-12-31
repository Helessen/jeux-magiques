import { computed, inject, Injectable, signal } from '@angular/core';
import { JEUX } from '../../catalogue';
import { SauvegardeChateau } from '../../chateau/histoire';
import { Classe, convient } from '../../moteur/classe';
import { Profils } from '../../services/profils';
import { Suivi } from '../../services/suivi';
import { debutDuJour, versJour } from '../../suivi/dates';
import { trouverAides } from '../../suivi/aides';
import { basesARevoir } from '../../suivi/bases';
import { calculerEvolution } from '../../suivi/evolution';
import { bilanParDomaine, JOURS_OBSERVES } from '../../suivi/points';
import { Note, trierNotes } from '../../suivi/note';
import { Profil } from '../../suivi/profil';
import { proposerPlanning } from '../../suivi/proposition';
import { Seance } from '../../suivi/seance';
import { annoncerChangement, Reperes, REPERES_DE_BASE, Seuils, seuilsDe } from '../../suivi/seuils';
import { Periode } from '../../suivi/temps';

export const PERIODES: Periode[] = [
  { nom: '7 derniers jours', jours: 7 },
  { nom: '30 derniers jours', jours: 30 },
  { nom: 'Depuis le début', jours: null },
];

const EXERCICES = JEUX.map((jeu) => jeu.exercice);

/** Où en est un enfant sur le dernier mois, à partir de toutes ses parties. */
export const bilanRecent = (
  seances: readonly Seance[],
  seuils: Seuils,
  classe: Classe | undefined,
) => {
  const debut = debutDuJour(new Date(), 1 - JOURS_OBSERVES).getTime();
  return bilanParDomaine(
    seances.filter((s) => s.debut >= debut),
    EXERCICES,
    seuils,
    classe,
  );
};

/**
 * Ce que les onglets de l'espace parent partagent : l'enfant affiché et ses parties. L'espace en
 * crée un exemplaire à son ouverture : les choix du parent sont gardés quand il change d'onglet.
 */
@Injectable()
export class SuiviAffiche {
  private readonly suivi = inject(Suivi);
  private readonly profils = inject(Profils);

  readonly groupes = this.profils.groupes;
  private readonly idGroupe = signal(this.profils.groupeActif()?.id);
  /** Le groupe affiché, qui n'est pas forcément celui qui joue. */
  readonly groupe = computed(
    () => this.groupes().find((g) => g.id === this.idGroupe()) ?? this.profils.groupeActif(),
  );
  readonly enfants = computed(() => this.profils.enfantsDe(this.groupe()));
  private readonly idEnfant = signal(this.profils.actif()?.id);
  /** L'enfant dont on regarde le suivi. Il n'y en a pas si le groupe est vide. */
  readonly enfant = computed<Profil | undefined>(
    () => this.enfants().find((p) => p.id === this.idEnfant()) ?? this.enfants()[0],
  );
  readonly autresEnfants = computed(() => this.enfants().filter((p) => p !== this.enfant()));

  /** Les parties de tous les enfants, ou null avant la fin de la lecture. */
  readonly toutes = signal<readonly Seance[] | null>(null);
  readonly seances = computed(() =>
    (this.toutes() ?? []).filter((s) => s.profil === this.enfant()?.id),
  );

  private readonly chateaux = signal<ReadonlyMap<string, SauvegardeChateau>>(new Map());
  /** L'histoire du château de l'enfant affiché, s'il l'a commencée. */
  readonly chateau = computed(() => this.chateaux().get(this.enfant()?.id ?? '') ?? null);

  private readonly toutesNotes = signal<readonly Note[]>([]);
  /** Les notes de l'enfant affiché, de la plus ancienne à la plus récente. */
  readonly notes = computed(() =>
    trierNotes(this.toutesNotes().filter((n) => n.profil === this.enfant()?.id)),
  );
  /** Les notes pas encore enregistrées, une par enfant : l'une ne doit pas aller chez l'autre. */
  private readonly brouillons = signal<Readonly<Record<string, string>>>({});
  readonly brouillon = computed(() => this.brouillons()[this.enfant()?.id ?? ''] ?? '');

  /** La période de l'onglet Résultats. */
  readonly periode = signal(PERIODES[0]);
  readonly seancesPeriode = computed(() => {
    const seances = this.seances();
    const { jours } = this.periode();
    if (jours === null) return seances;
    const debut = debutDuJour(new Date(), 1 - jours).getTime();
    return seances.filter((s) => s.debut >= debut);
  });

  private readonly _reperes = signal(REPERES_DE_BASE);
  /** Les pourcentages de l'année, choisis par l'adulte ou de base. */
  readonly reperes = this._reperes.asReadonly();
  /** Ceux qui comptent aujourd'hui. */
  readonly seuils = computed(() => seuilsDe(new Date(), this.reperes()));

  private readonly annonceLue = signal<string | null>(null);
  /** Le changement de repères à expliquer, tant que l'adulte ne l'a pas lu. */
  readonly annonce = computed(() => {
    const annonce = annoncerChangement(new Date(), this.reperes());
    return annonce?.id === this.annonceLue() ? null : annonce;
  });

  /** Où en est l'enfant en lecture et en maths, sur le dernier mois, quelle que soit la période. */
  readonly bilans = computed(() =>
    bilanRecent(this.seances(), this.seuils(), this.enfant()?.classe),
  );
  /** Les bases des années précédentes à revoir, pour ce qui reste difficile. */
  readonly revisions = computed(() =>
    basesARevoir(this.bilans(), EXERCICES, this.enfant()?.classe),
  );
  /** Ce que l'adulte peut proposer là où l'enfant bloque, ou débute difficilement. */
  readonly aides = computed(() =>
    trouverAides(
      this.bilans(),
      this.revisions(),
      this.seances(),
      EXERCICES,
      this.reperes().premiersEssais,
    ),
  );
  /** Le jeu dont l'adulte a demandé à voir l'activité, depuis les résultats. */
  readonly activiteDemandee = signal<string | null>(null);
  /** Ses progrès depuis ses premières parties. */
  readonly evolution = computed(() => calculerEvolution(this.seances(), EXERCICES));
  /** Un planning adapté à ce bilan, ou null si l'enfant n'a pas encore assez joué. */
  readonly proposition = computed(() => {
    const classe = this.enfant()?.classe;
    const jeux = EXERCICES.filter((jeu) => convient(jeu, classe));
    return proposerPlanning(this.bilans(), jeux, classe, this.revisions());
  });
  /** Vrai si le PDF contient les notes. */
  readonly avecNotes = signal(true);
  /** Vrai quand le parent a demandé, depuis les résultats, à voir ce planning. */
  readonly propositionDemandee = signal(false);

  /** Les notes de la même période, pour le PDF. */
  readonly notesPeriode = computed(() => {
    const { jours } = this.periode();
    if (jours === null) return this.notes();
    const debut = versJour(debutDuJour(new Date(), 1 - jours));
    return this.notes().filter((n) => n.date >= debut);
  });

  /** Le jour choisi dans le calendrier. */
  readonly jour = signal(new Date());

  private readonly _erreur = signal('');
  /** Le dernier problème rencontré, affiché au-dessus de l'onglet. */
  readonly erreur = this._erreur.asReadonly();

  choisirGroupe(id: string): void {
    this.idGroupe.set(id);
    this.activiteDemandee.set(null);
  }

  choisirEnfant(id: string): void {
    this.idEnfant.set(id);
    this.activiteDemandee.set(null);
  }

  /** À refaire quand un enfant est ajouté ou supprimé : ses parties changent avec lui. */
  async charger(): Promise<void> {
    try {
      const [seances, notes, reperes, annonceLue] = await Promise.all([
        this.suivi.lireSeances(),
        this.suivi.lireNotes(),
        this.suivi.lireReperes(),
        this.suivi.lireAnnonceLue(),
      ]);
      this.toutesNotes.set(notes);
      this._reperes.set(reperes);
      this.annonceLue.set(annonceLue);
      this.toutes.set(seances);
      this.chateaux.set(await this.suivi.lireChateaux());
    } catch (erreur) {
      this.signaler("Les résultats n'ont pas pu être lus sur cet appareil.", erreur);
    }
  }

  /** Faux si rien n'est enregistré. */
  async garderReperes(reperes: Reperes): Promise<boolean> {
    try {
      await this.suivi.enregistrerReperes(reperes);
      this._reperes.set(reperes);
      return true;
    } catch (erreur) {
      this.signaler("Les repères n'ont pas pu être enregistrés.", erreur);
      return false;
    }
  }

  async garderAnnonceLue(id: string): Promise<void> {
    this.annonceLue.set(id);
    try {
      await this.suivi.enregistrerAnnonceLue(id);
    } catch (erreur) {
      console.error(erreur); // la bulle reviendra, rien de grave
    }
  }

  ecrireBrouillon(enfant: string, texte: string): void {
    this.brouillons.update((brouillons) => ({ ...brouillons, [enfant]: texte }));
  }

  /** Ajoute une note, ou remplace celle qui a le même identifiant. Faux si rien n'est enregistré. */
  async garderNote(note: Note): Promise<boolean> {
    try {
      await this.suivi.enregistrerNote(note);
      this.toutesNotes.update((notes) => [...notes.filter((n) => n.id !== note.id), note]);
      return true;
    } catch (erreur) {
      this.signaler("La note n'a pas pu être enregistrée.", erreur);
      return false;
    }
  }

  async supprimerNote(id: string): Promise<void> {
    try {
      await this.suivi.supprimerNote(id);
      this.toutesNotes.update((notes) => notes.filter((n) => n.id !== id));
    } catch (erreur) {
      this.signaler("La note n'a pas pu être supprimée.", erreur);
    }
  }

  /** Le détail va dans la console, et le message au parent. */
  signaler(message: string, erreur: unknown): void {
    console.error(erreur);
    this._erreur.set(message);
  }
}
