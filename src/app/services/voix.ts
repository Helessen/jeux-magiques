import { inject, Injectable, signal } from '@angular/core';
import { FAMILLE } from '../donnees/famille';
import { Parole } from '../moteur/exercice';
import { slug } from '../moteur/texte';
import { Enregistrements } from './enregistrements';

/** Le fichier de cette parole, dans le dossier public/sons du projet. */
const adresse = (cle: string): string => `sons/${cle}.mp3`;

const MOTS_FAMILLE = new Set(FAMILLE.map((mot) => `ecrit-${slug(mot)}`));

/**
 * Le prénom d'un enfant est dans cette clé. Demander son fichier l'enverrait à l'hébergeur du site :
 * seules la voix du micro et celle de l'ordinateur le disent.
 */
export const contientPrenom = (cle: string): boolean =>
  cle.startsWith('ecrit-') && !MOTS_FAMILLE.has(cle);

const fichierExiste = async (cle: string): Promise<boolean> => {
  if (contientPrenom(cle)) return false;
  const reponse = await fetch(adresse(cle), { cache: 'no-store' }).catch(() => null);
  // Certains hébergeurs renvoient la page d'accueil quand un fichier n'existe pas
  return !!reponse?.ok && !!reponse.headers.get('content-type')?.startsWith('audio/');
};

/** Certaines voix sont calculées sur Internet : hors ligne, seules celles de l'appareil parlent. */
const voixUtilisables = (synthese: SpeechSynthesis): SpeechSynthesisVoice[] =>
  synthese.getVoices().filter((v) => v.localService || navigator.onLine);

/**
 * La voix française de l'ordinateur. Celle de l'appareil d'abord : une voix en ligne envoie à son
 * service les phrases à lire, donc le prénom de l'enfant.
 */
const voixFrancaise = (liste: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null => {
  const voix = liste.filter((v) => v.lang.startsWith('fr'));
  const locales = voix.filter((v) => v.localService);
  const choix = locales.length > 0 ? locales : voix;
  return choix.find((v) => v.lang === 'fr-FR') ?? choix[0] ?? null;
};

/** D'où vient la voix du parent : enregistrée au micro, ou déposée dans le dossier. */
export type Source = 'micro' | 'fichier';
/** La voix de l'ordinateur : installée, fournie par un service en ligne, ou introuvable. */
export type OrigineSynthese = 'appareil' | 'en-ligne' | 'inconnue';

/** Dit les phrases : la voix du micro, sinon le fichier sons/<clé>.mp3, sinon la synthèse. */
@Injectable({ providedIn: 'root' })
export class Voix {
  private readonly enregistrements = inject(Enregistrements);
  private readonly synthese: SpeechSynthesis | undefined = globalThis.speechSynthesis;
  private readonly _origineSynthese = signal<OrigineSynthese>('inconnue');
  /** Pour dire à l'adulte si les phrases lues peuvent quitter l'appareil. */
  readonly origineSynthese = this._origineSynthese.asReadonly();
  private readonly sonsAbsents = new Set<string>();
  private audioCourant: HTMLAudioElement | null = null;
  /** Garde une référence : sans elle, Chrome peut interrompre la phrase en cours. */
  private phraseCourante: SpeechSynthesisUtterance | null = null;
  /** Change à chaque nouvelle phrase, ce qui annule la précédente. */
  private jeton = 0;

  constructor() {
    this.chercherOrigine();
    // Le navigateur charge souvent la liste des voix un peu après la page
    this.synthese?.addEventListener?.('voiceschanged', () => this.chercherOrigine());
  }

  /** Se termine quand tout a été dit, ou dès qu'une autre phrase prend la place. */
  async dire(paroles: readonly Parole[]): Promise<void> {
    this.arreter();
    const monJeton = this.jeton;
    let i = 0;
    while (i < paroles.length) {
      if (!this.sonsAbsents.has(paroles[i].cle)) {
        const joue = await this.jouerEnregistrement(paroles[i]);
        if (monJeton !== this.jeton) return;
        if (joue) i++;
        else this.sonsAbsents.add(paroles[i].cle);
        continue;
      }
      // Les morceaux sans enregistrement qui se suivent forment une seule phrase, plus naturelle
      const morceaux: string[] = [];
      const lente = paroles[i].lente;
      while (
        i < paroles.length &&
        paroles[i].lente === lente &&
        this.sonsAbsents.has(paroles[i].cle)
      ) {
        morceaux.push(paroles[i++].texte);
      }
      await this.synthetiser(morceaux.join(' '), lente);
      if (monJeton !== this.jeton) return;
    }
  }

  arreter(): void {
    this.jeton++;
    this.audioCourant?.pause();
    this.synthese?.cancel();
  }

  /** Cherche, parmi ces clés, celles qui ont un enregistrement, et l'utilise désormais. */
  async chercherEnregistrements(cles: readonly string[]): Promise<Map<string, Source>> {
    const auMicro = new Set(await this.enregistrements.lireCles());
    const sources = new Map<string, Source>();
    await Promise.all(
      cles.map(async (cle) => {
        if (auMicro.has(cle)) sources.set(cle, 'micro');
        else if (await fichierExiste(cle)) sources.set(cle, 'fichier');
        if (sources.has(cle)) this.sonsAbsents.delete(cle);
        else this.sonsAbsents.add(cle);
      }),
    );
    return sources;
  }

  async enregistrer(cle: string, son: ArrayBuffer): Promise<void> {
    await this.enregistrements.enregistrer(cle, son);
    this.sonsAbsents.delete(cle);
  }

  /** Efface la voix du micro. Renvoie ce qui la remplace : le fichier du dossier, s'il existe. */
  async effacer(cle: string): Promise<Source | undefined> {
    await this.enregistrements.effacer(cle);
    return (await this.chercherEnregistrements([cle])).get(cle);
  }

  private chercherOrigine(): void {
    // Même hors ligne, une voix en ligne compte : elle servira dès le retour d'Internet
    const voix = this.synthese && voixFrancaise(this.synthese.getVoices());
    this._origineSynthese.set(voix ? (voix.localService ? 'appareil' : 'en-ligne') : 'inconnue');
  }

  /** Renvoie false si l'enregistrement n'existe pas. */
  private async jouerEnregistrement({ cle, lente, fichier }: Parole): Promise<boolean> {
    const monJeton = this.jeton;
    const son = fichier ? undefined : await this.enregistrements.lire(cle).catch(() => undefined);
    // Une autre phrase a pu prendre la place pendant la lecture
    if (monJeton !== this.jeton) return true;
    if (!son && !fichier && contientPrenom(cle)) return false;
    const source = son
      ? URL.createObjectURL(new Blob([son], { type: 'audio/wav' }))
      : (fichier ?? adresse(cle));
    const joue = await new Promise<boolean>((fini) => {
      const audio = new Audio(source);
      this.audioCourant = audio;
      if (lente) audio.playbackRate = 0.65; // le navigateur garde la hauteur de la voix
      audio.onended = () => fini(true);
      audio.onpause = () => fini(true);
      audio.onerror = () => fini(false);
      // NotAllowedError : le navigateur attend un premier clic avant d'autoriser le son
      audio.play().catch((e: DOMException) => fini(e.name === 'NotAllowedError'));
    });
    if (son) URL.revokeObjectURL(source);
    return joue;
  }

  private synthetiser(texte: string, lente = false): Promise<void> {
    const synthese = this.synthese;
    if (!synthese) return Promise.resolve();
    return new Promise((fini) => {
      const phrase = new SpeechSynthesisUtterance(texte);
      phrase.lang = 'fr-FR';
      phrase.rate = lente ? 0.45 : 0.85; // un peu plus lent pour les enfants
      phrase.voice = voixFrancaise(voixUtilisables(synthese));
      phrase.onend = () => fini();
      phrase.onerror = () => fini();
      // Certains navigateurs n'envoient jamais « onend »
      setTimeout(fini, 1500 + texte.length * (lente ? 220 : 110));
      this.phraseCourante = phrase;
      synthese.speak(phrase);
    });
  }
}
