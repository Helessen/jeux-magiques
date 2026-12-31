import { computed, inject, Injectable, OnDestroy, signal } from '@angular/core';
import { niveauDeDepart, niveauxPour } from '../moteur/classe';
import { Bilan, Partie } from '../moteur/partie';
import { Correction, Exercice, Mode, modeEnregistre, Niveau, Parole } from '../moteur/exercice';
import { ERREURS_AVANT_INDICE, EtapeIndice, Indice } from '../moteur/indice';
import { autocollantDe } from '../suivi/album';
import { ResultatSeance, Seance } from '../suivi/seance';
import { notionsARevoir } from '../suivi/revision';
import { Profils } from './profils';
import { Suivi } from './suivi';
import { Voix } from './voix';

/** Temps minimum pour profiter du « bravo », même si la voix est coupée. */
const DUREE_BRAVO = 1400;
const PAUSE_AVANT_SUITE = 500;
/** Laisse le temps de voir ce qui s'éclaire, même si la voix est coupée. */
const DUREE_ETAPE = 700;

/** Au-delà, l'enfant a sans doute quitté la tablette : ce temps ne compte pas. */
const DUREE_MAX_QUESTION = 120_000;

const attendre = (ms: number) => new Promise<void>((fini) => setTimeout(fini, ms));

/**
 * Relie le moteur (qui ignore l'écran) aux composants : il expose l'état de la partie sous forme
 * de signaux et fait parler la voix. L'écran de jeu en crée un exemplaire pour lui et ses enfants.
 */
@Injectable()
export class PartieEnCours<Q = unknown, R = unknown> implements OnDestroy {
  private readonly voix = inject(Voix);
  private readonly suivi = inject(Suivi);
  /** L'enfant qui joue : on n'arrive ici qu'après l'avoir choisi. */
  private readonly profil = inject(Profils).actif()!;
  private partie: Partie<Q, R> | null = null;
  private exercice: Exercice<Q, R> | null = null;
  /** Les parties déjà jouées par cet enfant, par date de début. */
  private readonly historique = new Map<number, Seance>();
  private seance: Omit<Seance, 'resultats'> | null = null;
  private resultats: ResultatSeance[] = [];
  private debutQuestion = 0;
  /** Change dès que l'enfant agit, ce qui interrompt l'aide en cours. */
  private jetonIndice = 0;

  private readonly _question = signal<Q | null>(null);
  private readonly _nbQuestions = signal(0);
  private readonly _numero = signal(0);
  private readonly _trouvee = signal(false);
  private readonly _mauvaisesReponses = signal<readonly R[]>([]);
  private readonly _pret = signal(true);
  private readonly _bilan = signal<Bilan | null>(null);

  private readonly _indice = signal<Indice | null>(null);
  private readonly _etape = signal<EtapeIndice | null>(null);

  readonly nbQuestions = this._nbQuestions.asReadonly();
  readonly numero = this._numero.asReadonly();
  /** Vrai pendant le « bravo » : les réponses sont alors ignorées. */
  readonly trouvee = this._trouvee.asReadonly();
  readonly mauvaisesReponses = this._mauvaisesReponses.asReadonly();
  readonly bilan = this._bilan.asReadonly();
  /** Faux tant que l'enfant n'a pas fini la préparation de la question : il ne peut pas répondre. */
  readonly pret = this._pret.asReadonly();
  /** L'aide donnée après plusieurs erreurs, et l'étape en train d'être dite. */
  readonly indice = this._indice.asReadonly();
  readonly etape = this._etape.asReadonly();
  readonly enCours = computed(() => this._question() !== null && this._bilan() === null);
  readonly consigne = computed(() => {
    const question = this._question();
    if (question === null) return null;
    return (
      (!this._pret() && this.exercice!.preparation?.(question)) || this.exercice!.consigne(question)
    );
  });
  readonly question = computed(() => {
    const question = this._question();
    if (question === null) throw new Error("Aucune partie n'est en cours");
    return question;
  });

  /** Vrai quand l'enfant a quitté l'écran du jeu. */
  fermee = false;
  /** Se termine quand les anciennes parties sont lues : elles donnent le niveau et les révisions. */
  readonly prete: Promise<void>;

  constructor() {
    this.prete = this.suivi
      .lireSeances(this.profil.id)
      .then((seances) => {
        for (const seance of seances) this.historique.set(seance.debut, seance);
      })
      .catch((erreur) => console.error('Historique illisible', erreur));
  }

  /** Le dernier mode joué par l'enfant, ou null s'il découvre le jeu. */
  dernierMode(idExercice: string): string | null {
    return this.dernieres((s) => s.exercice === idExercice)[0]?.mode ?? null;
  }

  /** L'autocollant de la partie qui vient de finir, ou null si elle n'en donne pas. */
  autocollantGagne(): string | null {
    return this.seance && autocollantDe(this.seance.debut, [...this.historique.values()]);
  }

  /** Sans niveau choisi, la partie reprend au dernier niveau atteint et s'adapte à l'enfant. */
  demarrer(jeu: Exercice<Q, R>, mode: Mode, niveauChoisi: Niveau | null): void {
    const nomMode = modeEnregistre(mode);
    const niveau = niveauChoisi ?? this.dernierNiveau(jeu, nomMode);
    const exercice = { ...jeu, niveaux: niveauxPour(jeu.niveaux, this.profil.classe) };
    this.exercice = exercice;
    this.partie = new Partie(
      exercice,
      { niveau, mode, prenom: this.profil.prenom },
      {
        adaptatif: niveauChoisi === null,
        aRevoir: notionsARevoir([...this.historique.values()], exercice.id, nomMode, new Date()),
      },
    );
    this._nbQuestions.set(this.partie.nbQuestions);
    this.seance = {
      debut: Date.now(),
      profil: this.profil.id,
      exercice: exercice.id,
      mode: nomMode,
      niveau: niveau.nom,
      automatique: niveauChoisi === null,
      nbQuestions: this.partie.nbQuestions,
    };
    this.resultats = [];
    this._bilan.set(null);
    this.afficherQuestion();
  }

  repondre(reponse: R): Correction | null {
    const partie = this.partie;
    if (!partie || this._trouvee() || !this._pret()) return null;
    const correction = partie.repondre(reponse);
    this.arreterIndice();
    const paroleFinie = this.direEnEclairant(correction.paroles);
    if (correction.juste) {
      this._trouvee.set(true);
      this.noterResultat(partie);
      void this.continuerApres(paroleFinie, partie);
    } else {
      this._mauvaisesReponses.update((reponses) => [...reponses, reponse]);
      void this.aiderApres(paroleFinie);
    }
    return correction;
  }

  repeterConsigne(): void {
    // Pendant le « bravo », répéter la consigne couperait la voix et brouillerait le message
    const consigne = this.consigne();
    if (!consigne || this._trouvee()) return;
    this.arreterIndice();
    void this.voix.dire(consigne.parlee);
  }

  /**
   * Dit ce que l'enfant demande à entendre : le nom d'une image, le son d'une boîte… Renvoie true
   * s'il a écouté jusqu'au bout, sans toucher autre chose.
   */
  async ecouter(paroles: readonly Parole[]): Promise<boolean> {
    if (this._trouvee()) return false;
    this.arreterIndice();
    const jeton = this.jetonIndice;
    await this.voix.dire(paroles);
    return jeton === this.jetonIndice;
  }

  /** La préparation est finie : pose enfin la question. */
  finirPreparation(): void {
    this._pret.set(true);
    this.repeterConsigne();
  }

  /** À appeler quand l'enfant a avancé dans sa réponse : l'aide ne vaut plus pour la suite. */
  effacerIndice(): void {
    this.arreterIndice();
    this._indice.set(null);
  }

  /** Fait taire la voix, le temps de changer les réglages. */
  suspendre(): void {
    this.arreterIndice();
    this.voix.arreter();
  }

  /** Abandonne la partie. */
  quitter(): void {
    this.partie = null;
    this._question.set(null);
    this._bilan.set(null);
    this.effacerIndice();
    this.voix.arreter();
  }

  ngOnDestroy(): void {
    this.fermee = true;
    this.quitter();
  }

  private dernierNiveau(exercice: Exercice<Q, R>, mode: string | null): Niveau {
    const [derniere] = this.dernieres(
      (s) => !!s.automatique && s.exercice === exercice.id && s.mode === mode,
    );
    const atteint = exercice.niveaux.find((n) => n.nom === derniere?.niveau);
    if (!atteint) return niveauDeDepart(exercice, this.profil.classe);
    // Un niveau atteint autrefois, mais réservé à une autre classe : on reprend au plus haut permis
    const ouverts = niveauxPour(exercice.niveaux, this.profil.classe);
    return ouverts.includes(atteint) ? atteint : ouverts.at(-1)!;
  }

  /** Les parties qui conviennent, de la plus récente à la plus ancienne. */
  private dernieres(convient: (seance: Seance) => boolean): Seance[] {
    return [...this.historique.values()].filter(convient).sort((a, b) => b.debut - a.debut);
  }

  /** Après assez d'erreurs, dit l'aide étape par étape. La dernière étape reste éclairée. */
  private async aiderApres(paroleFinie: Promise<void>): Promise<void> {
    const exercice = this.exercice!;
    const question = this.question();
    const erreurs = this._mauvaisesReponses();
    const seuil = exercice.seuilIndice?.(question) ?? ERREURS_AVANT_INDICE;
    if (!exercice.indice || erreurs.length < seuil) return;
    const jeton = this.jetonIndice;
    await paroleFinie;
    if (jeton !== this.jetonIndice) return;
    const indice = exercice.indice(question, erreurs);
    this._indice.set(indice);
    for (const etape of indice.etapes) {
      this._etape.set(etape);
      await Promise.all([this.voix.dire(etape.paroles), attendre(DUREE_ETAPE)]);
      if (jeton !== this.jetonIndice) return;
    }
  }

  /** Chaque parole qui a une cible est dite à part : sa cible s'éclaire, puis s'éteint. */
  private async direEnEclairant(paroles: readonly Parole[]): Promise<void> {
    const jeton = this.jetonIndice;
    const premiere = paroles.findIndex(({ cible }) => cible !== undefined);
    if (premiere === -1) return this.voix.dire(paroles);
    if (premiere > 0) await this.voix.dire(paroles.slice(0, premiere));
    for (const parole of paroles.slice(premiere)) {
      if (jeton !== this.jetonIndice) return;
      this._etape.set({ paroles: [parole], cible: parole.cible });
      await Promise.all([this.voix.dire([parole]), attendre(DUREE_ETAPE)]);
    }
    if (jeton === this.jetonIndice) this._etape.set(null);
  }

  private arreterIndice(): void {
    this.jetonIndice++;
    this._etape.set(null);
  }

  /** Enregistre après chaque question : une partie abandonnée compte aussi. */
  private noterResultat(partie: Partie<Q, R>): void {
    const duree = Math.min(Date.now() - this.debutQuestion, DUREE_MAX_QUESTION);
    this.resultats = [...this.resultats, { ...partie.resultats.at(-1)!, duree }];
    const seance: Seance = {
      ...this.seance!,
      niveau: partie.niveau.nom,
      resultats: this.resultats,
    };
    this.historique.set(seance.debut, seance);
    // Si l'enregistrement échoue, l'enfant doit pouvoir continuer à jouer
    this.suivi
      .enregistrer(seance)
      .catch((erreur) => console.error("Le résultat n'a pas été enregistré", erreur));
  }

  private async continuerApres(paroleFinie: Promise<void>, partie: Partie<Q, R>): Promise<void> {
    await Promise.all([paroleFinie, attendre(DUREE_BRAVO)]);
    await attendre(PAUSE_AVANT_SUITE);
    if (this.partie !== partie) return; // l'enfant a quitté la partie entre-temps
    if (partie.terminee) {
      const bilan = partie.bilan();
      this._bilan.set(bilan);
      void this.voix.dire(bilan.paroles);
    } else {
      partie.questionSuivante();
      this.afficherQuestion();
    }
  }

  private afficherQuestion(): void {
    this.debutQuestion = Date.now();
    this._trouvee.set(false);
    this._mauvaisesReponses.set([]);
    this.effacerIndice();
    this._numero.set(this.partie!.numero);
    this._question.set(this.partie!.question);
    this._pret.set(!this.exercice!.preparation?.(this.partie!.question));
    this.repeterConsigne();
  }
}

/** À utiliser dans la vue d'un jeu, qui connaît le type de ses questions et de ses réponses. */
export const injecterPartie = <Q, R>(): PartieEnCours<Q, R> =>
  inject<PartieEnCours<Q, R>>(PartieEnCours);
