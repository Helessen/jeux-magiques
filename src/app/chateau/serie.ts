import { DestroyRef, inject, signal } from '@angular/core';
import { Consigne, Correction, Exercice, Parole } from '../moteur/exercice';
import { ERREURS_AVANT_INDICE, EtapeIndice } from '../moteur/indice';
import { BRAVOS } from '../moteur/paroles';
import { Voix } from '../services/voix';
import { attendre } from './animation';
import { Resultat } from './histoire';
import { Detour, PartieChateau } from './partie-chateau';

const DUREE_ETAPE = 700;
const PAUSE = 300;
/** Le temps de voir la fête avant l'épreuve suivante. */
const DUREE_FIN = 1300;
const TIRAGES_MAX = 20;
export const CACHOT = 'cachot';

/** Ce qui arrive à l'enfant qui essaie les réponses au hasard. */
export interface OptionsDetour<Q, R> {
  vers: Detour;
  /** Le nombre d'erreurs qui y mène. */
  erreurs: number;
  /** Dit pendant qu'il y part, à la place de l'explication : la question va changer. */
  paroles: (reponse: R) => readonly Parole[];
  partir?: (reponse: R, question: Q) => Promise<void>;
}

export interface OptionsSerie<Q, R> {
  /** Le nom de l'épreuve dans les résultats. */
  id: string;
  nombre?: number;
  mode?: number;
  /** Le niveau de l'exercice : celui de la difficulté choisie, sans précision. */
  niveau?: number;
  /** Remplace la consigne du jeu : on parle de marches, pas de grenouille. */
  consigne?: (question: Q) => Consigne;
  /** Dite à partir de la deuxième question : l'enfant sait déjà quoi faire. */
  consigneCourte?: (question: Q) => readonly Parole[];
  paroles?: (question: Q, correction: Correction, reponse: R) => readonly Parole[];
  /** Une fois par question. Si l'enfant se trompe encore ensuite, l'aide arrive tout de suite. */
  detour?: OptionsDetour<Q, R>;
  /** Un seul essai par question : une erreur est expliquée, puis l'histoire continue. */
  unEssai?: boolean;
  /** Dit si la question est la dernière, quand leur nombre dépend des réponses. */
  derniere?: (question: Q, juste: boolean) => boolean;
  /** Dit quand tout est gagné. */
  fin: Parole;
  /** Les images de l'histoire : la réussite est attendue avant la question suivante. */
  reussir: (question: Q) => Promise<void>;
  /** Joué avant de dire que c'est faux : l'enfant court jusqu'à la mauvaise dalle. */
  avantErreur?: (reponse: R, question: Q, detour: boolean) => Promise<void>;
  rater?: (reponse: R, question: Q) => Promise<void>;
  /** Entre deux questions, avant de montrer la suivante. */
  entre?: () => Promise<void>;
  /** La nouvelle question vient d'apparaître : la scène reprend au début. */
  nouvelle?: () => void;
  /** Ce qui suit la réussite. Sans précision : l'épreuve suivante. */
  suite?: () => void;
}

/**
 * Quelques questions d'un jeu déjà connu, racontées par une épreuve du château. Elle a les mêmes
 * signaux que PartieEnCours : les vues des autres jeux peuvent donc servir ici telles quelles.
 */
export class Serie<Q, R> {
  private readonly voix = inject(Voix);
  private readonly partie = inject(PartieChateau);
  private readonly piocher: () => Q;
  private readonly notions = new Set<string>();
  private readonly acquis: Resultat[] = [];
  private fermee = false;
  /** Change dès que l'enfant agit, ce qui interrompt l'aide en cours. */
  private jeton = 0;
  private aide = false;
  /** Vrai pendant l'animation d'une erreur : une autre réponse la couperait. */
  private occupee = false;
  private erreursDeSuite = 0;
  /** La question ratée avant le détour : c'est elle que l'adulte lira dans les résultats. */
  private ratee: { notion: string; erreurs: number } | null = null;

  readonly nombre: number;
  readonly rang = signal(0);
  readonly question;
  readonly trouvee = signal(false);
  readonly mauvaisesReponses = signal<readonly R[]>([]);
  readonly etape = signal<EtapeIndice | null>(null);
  readonly aideEcrite = signal<string | null>(null);
  readonly gagnee = signal(false);
  /** Vrai quand l'enfant a besoin d'aide, dans une série à un seul essai. */
  readonly secours = signal(false);

  constructor(
    private readonly exercice: Exercice<Q, R>,
    private readonly options: OptionsSerie<Q, R>,
  ) {
    const { niveau = this.partie.difficulte(), mode = 0, nombre = 3 } = options;
    this.nombre = nombre;
    this.piocher = exercice.creerGenerateur(
      {
        niveau: exercice.niveaux[niveau],
        mode: exercice.modes[mode],
        prenom: this.partie.prenom(),
      },
      Math.random,
    );
    this.question = signal(this.nouvelle());
    inject(DestroyRef).onDestroy(() => {
      this.fermee = true;
      this.voix.arreter();
    });
    this.repeter();
  }

  consigne(): Consigne {
    return (this.options.consigne ?? this.exercice.consigne)(this.question());
  }

  repeter(): void {
    if (this.trouvee() && !this.gagnee()) return;
    this.effacerIndice();
    void this.voix.dire(this.gagnee() ? [this.options.fin] : this.consigne().parlee);
  }

  /** Quand l'enfant avance dans sa réponse, l'aide se tait. */
  effacerIndice(): void {
    this.jeton++;
    this.etape.set(null);
  }

  repondre(reponse: R): Correction | null {
    // L'épreuve attend, cachée, pendant que l'enfant fait un détour
    if (this.trouvee() || (this.partie.detour() && this.options.id !== CACHOT)) return null;
    if (this.occupee) return null;
    const question = this.question();
    const correction = this.exercice.corriger(question, reponse);
    this.effacerIndice();
    if (correction.juste) {
      this.trouvee.set(true);
      const fin = this.estDerniere(question, true);
      // Le rythme d'abord : un mot suffit, l'histoire montre le reste
      const dit = this.voix.dire([fin ? this.options.fin : BRAVOS[this.rang() % BRAVOS.length]]);
      void this.continuer(Promise.all([dit, this.options.reussir(question)]), fin);
      return correction;
    }
    this.mauvaisesReponses.update((toutes) => [...toutes, reponse]);
    const { detour } = this.options;
    if (detour && !this.ratee && this.mauvaisesReponses().length >= detour.erreurs) {
      void this.devier(detour, reponse, question);
      return correction;
    }
    const paroles = this.options.paroles?.(question, correction, reponse) ?? correction.paroles;
    const montre = this.montrerErreur(reponse, question, paroles);
    if (this.options.unEssai) {
      this.trouvee.set(true);
      void this.continuer(montre, this.estDerniere(question, false));
    } else {
      void this.aider(montre);
    }
    return correction;
  }

  private estDerniere(question: Q, juste: boolean): boolean {
    return this.options.derniere?.(question, juste) ?? this.rang() === this.nombre - 1;
  }

  private async montrerErreur(reponse: R, question: Q, paroles: readonly Parole[]): Promise<void> {
    const { avantErreur, rater } = this.options;
    this.occupee = true;
    if (avantErreur) {
      this.voix.arreter();
      await avantErreur(reponse, question, false);
      if (this.fermee) return;
    }
    const dit = this.voix.dire(paroles);
    await rater?.(reponse, question);
    // L'enfant peut répondre dès que son personnage est prêt, sans attendre la fin de la phrase
    this.occupee = false;
    await dit;
  }

  /** L'enfant part au cachot ou contre les gardes, puis retrouve une autre question. */
  private async devier(detour: OptionsDetour<Q, R>, reponse: R, question: Q): Promise<void> {
    this.occupee = true;
    this.voix.arreter();
    await this.options.avantErreur?.(reponse, question, true);
    if (this.fermee) return;
    const dit = this.voix.dire(detour.paroles(reponse));
    await Promise.all([dit, detour.partir?.(reponse, question)]);
    if (this.fermee) return;
    await this.partie.devier(detour.vers);
    if (this.fermee) return;
    this.ratee = {
      notion: this.exercice.notion(question),
      erreurs: this.mauvaisesReponses().length,
    };
    this.occupee = false;
    this.poser();
    this.repeter();
  }

  /** Pose une nouvelle question, sans changer de rang. */
  private poser(): void {
    this.aide = false;
    this.aideEcrite.set(null);
    this.mauvaisesReponses.set([]);
    this.question.set(this.nouvelle());
    this.options.nouvelle?.();
  }

  private async continuer(fini: Promise<unknown>, fin: boolean): Promise<void> {
    await fini;
    if (this.fermee) return;
    const erreurs = this.mauvaisesReponses().length;
    this.acquis.push({
      notion: this.ratee?.notion ?? this.exercice.notion(this.question()),
      erreurs: erreurs + (this.ratee?.erreurs ?? 0),
      aide: this.aide || this.secours(),
    });
    this.ratee = null;
    if (fin) {
      this.partie.noter(this.options.id, this.acquis);
      this.rang.update((rang) => rang + 1);
      this.gagnee.set(true);
      await attendre(DUREE_FIN);
      if (this.fermee) return;
      if (this.options.suite) this.options.suite();
      else this.partie.suivante();
      return;
    }
    await Promise.all([attendre(PAUSE), this.options.entre?.()]);
    if (this.fermee) return;
    if (this.options.unEssai) {
      this.erreursDeSuite = erreurs > 0 ? this.erreursDeSuite + 1 : 0;
      this.secours.set(this.erreursDeSuite >= ERREURS_AVANT_INDICE);
    }
    this.rang.update((rang) => rang + 1);
    this.poser();
    this.trouvee.set(false);
    const courte = this.options.consigneCourte?.(this.question());
    void this.voix.dire(courte ?? this.consigne().parlee);
  }

  private async aider(dit: Promise<void>): Promise<void> {
    const jeton = this.jeton;
    const [question, erreurs] = [this.question(), this.mauvaisesReponses()];
    const seuil = this.ratee ? 1 : (this.exercice.seuilIndice?.(question) ?? ERREURS_AVANT_INDICE);
    if (erreurs.length >= seuil) this.aide = true;
    await dit;
    if (jeton !== this.jeton) return;
    if (!this.aide || !this.exercice.indice) return;
    const { ecrit, etapes } = this.exercice.indice(question, erreurs);
    this.aideEcrite.set(ecrit);
    for (const etape of etapes) {
      this.etape.set(etape);
      await Promise.all([this.voix.dire(etape.paroles), attendre(DUREE_ETAPE)]);
      if (jeton !== this.jeton) return;
    }
  }

  /** Une question dont la notion n'est pas encore sortie, si possible. */
  private nouvelle(): Q {
    let question = this.piocher();
    // Dans un combat, l'attaque et la défense alternent : piocher une fois de plus casserait l'ordre
    const tirages = this.options.unEssai ? 0 : TIRAGES_MAX;
    for (let i = 0; i < tirages && this.notions.has(this.exercice.notion(question)); i++) {
      question = this.piocher();
    }
    this.notions.add(this.exercice.notion(question));
    return question;
  }
}
