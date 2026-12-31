import { Correction, Exercice, Mode, Niveau, Parole, Reglages } from './exercice';
import { elementAuHasard, Hasard } from './hasard';
import { NiveauAdaptatif } from './niveau-adaptatif';
import {
  BRAVOS,
  DU_PREMIER_COUP,
  FIN_BIEN,
  FIN_CONTINUE,
  FIN_SUPER,
  paroleNombre,
  TU_AS_TROUVE,
} from './paroles';

/** Une question sur deux au plus est une révision : l'enfant doit aussi découvrir et réussir. */
const RYTHME_REVISIONS = 2;
/** Assez de tirages pour tomber presque à coup sûr sur la notion la plus rare. */
const TIRAGES_MAX = 500;

/** Ce qu'on retient d'une question, pour le suivi des progrès. */
export interface Resultat {
  notion: string;
  erreurs: number;
}

export interface OptionsPartie {
  /** Le niveau change selon les réussites. Celui des réglages n'est que le point de départ. */
  adaptatif?: boolean;
  /** Notions à revoir en priorité. */
  aRevoir?: readonly string[];
  hasard?: Hasard;
}

export interface Bilan {
  score: number;
  total: number;
  message: string;
  paroles: Parole[];
}

/**
 * Le déroulement d'une partie, valable pour tous les jeux : enchaîner les questions,
 * compter les points (seulement si la réponse est trouvée du premier coup) et faire le bilan.
 */
export class Partie<Q, R, N extends Niveau = Niveau, M extends Mode = Mode> {
  readonly nbQuestions: number;
  private readonly hasard: Hasard;
  private readonly adaptatif: NiveauAdaptatif | null;
  private readonly aRevoir: string[];
  private niveauCourant: N;
  private piocher: () => Q;
  private readonly resultatsAcquis: Resultat[] = [];
  private questionCourante: Q;
  private erreurs = 0;
  private trouvee = false;

  constructor(
    private readonly exercice: Exercice<Q, R, N, M>,
    private readonly reglages: Reglages<N, M>,
    { adaptatif = false, aRevoir = [], hasard = Math.random }: OptionsPartie = {},
  ) {
    this.hasard = hasard;
    this.niveauCourant = reglages.niveau;
    this.aRevoir = [...aRevoir];
    this.adaptatif = adaptatif
      ? new NiveauAdaptatif(
          exercice.niveaux.indexOf(reglages.niveau),
          exercice.niveaux.length,
          exercice.reussitesPourMonter,
        )
      : null;
    this.piocher = exercice.creerGenerateur(reglages, hasard);
    this.nbQuestions = reglages.mode.nbQuestions ?? exercice.nbQuestions;
    this.questionCourante = this.piocher();
  }

  /** Le niveau des prochaines questions. */
  get niveau(): N {
    return this.niveauCourant;
  }

  get question(): Q {
    return this.questionCourante;
  }

  /** Numéro de la question en cours, à partir de 0. */
  get numero(): number {
    return this.resultatsAcquis.length - (this.trouvee ? 1 : 0);
  }

  get resultats(): readonly Resultat[] {
    return this.resultatsAcquis;
  }

  get score(): number {
    return this.resultatsAcquis.filter((r) => r.erreurs === 0).length;
  }

  get terminee(): boolean {
    return this.resultatsAcquis.length === this.nbQuestions;
  }

  repondre(reponse: R): Correction {
    if (this.trouvee) throw new Error('La question a déjà été trouvée');
    const correction = this.exercice.corriger(this.questionCourante, reponse);
    if (!correction.juste) {
      this.erreurs++;
      return correction;
    }
    this.trouvee = true;
    this.resultatsAcquis.push({
      notion: this.exercice.notion(this.questionCourante),
      erreurs: this.erreurs,
    });
    this.adapterNiveau();
    return { juste: true, paroles: [elementAuHasard(BRAVOS, this.hasard), ...correction.paroles] };
  }

  questionSuivante(): void {
    if (!this.trouvee) throw new Error("La question en cours n'a pas encore été trouvée");
    if (this.terminee) throw new Error('La partie est terminée');
    this.trouvee = false;
    this.erreurs = 0;
    // Pour un jeu en séries, on révise au début d'une série, jamais au milieu
    const estRevision = this.exercice.serieEnCours
      ? !this.exercice.serieEnCours(this.questionCourante)
      : this.resultatsAcquis.length % RYTHME_REVISIONS === 1;
    this.questionCourante = (estRevision && this.trouverRevision()) || this.piocher();
  }

  bilan(): Bilan {
    const total = this.nbQuestions;
    const appreciation = apprecier(this.score / total);
    return {
      score: this.score,
      total,
      message: appreciation.texte,
      paroles: [appreciation, TU_AS_TROUVE, paroleNombre(this.score), DU_PREMIER_COUP],
    };
  }

  private adapterNiveau(): void {
    if (!this.adaptatif) return;
    this.adaptatif.noter(this.erreurs === 0);
    if (this.exercice.serieEnCours?.(this.questionCourante)) return;
    const niveau = this.exercice.niveaux[this.adaptatif.niveau];
    if (niveau === this.niveauCourant) return;
    this.niveauCourant = niveau;
    this.piocher = this.exercice.creerGenerateur({ ...this.reglages, niveau }, this.hasard);
  }

  /**
   * Cherche une question sur une notion à revoir, en tirant des questions jusqu'à tomber dessus.
   * Ainsi, aucun jeu n'a besoin de savoir fabriquer une question sur commande. Une notion absente
   * de ce niveau est laissée pour une autre partie.
   */
  private trouverRevision(): Q | null {
    const reglages = { ...this.reglages, niveau: this.niveauCourant };
    while (this.aRevoir.length > 0) {
      const notion = this.aRevoir.shift()!;
      let tirer = this.exercice.creerGenerateur(reglages, this.hasard);
      for (let i = 0; i < TIRAGES_MAX; i++) {
        const question = tirer();
        if (this.exercice.notion(question) === notion) {
          // La suite de la série vient du même générateur
          if (this.exercice.serieEnCours) this.piocher = tirer;
          return question;
        }
        // Une série se prend depuis le début : on en commence une autre
        if (this.exercice.serieEnCours) {
          tirer = this.exercice.creerGenerateur(reglages, this.hasard);
        }
      }
    }
    return null;
  }
}

const apprecier = (ratio: number): Parole => {
  if (ratio >= 0.8) return FIN_SUPER;
  if (ratio >= 0.5) return FIN_BIEN;
  return FIN_CONTINUE;
};
