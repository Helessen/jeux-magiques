import { Parole } from './exercice';
import { intervalle } from './hasard';
import { paroleNombre } from './paroles';

/** Un moment de l'aide : ce qu'on dit, et ce qui s'éclaire à l'écran pendant ce temps. */
export interface EtapeIndice {
  paroles: Parole[];
  /** Une carte, ou le nombre d'objets déjà comptés : la vue de chaque jeu sait quoi éclairer. */
  cible?: unknown;
}

/** L'aide donnée après plusieurs erreurs, étape par étape. */
export interface Indice {
  /** Remplace la consigne à l'écran. */
  ecrit: string;
  etapes: EtapeIndice[];
}

export const ERREURS_AVANT_INDICE = 2;

/** Avec trois cartes, il n'en reste qu'une après deux erreurs : l'aide doit arriver plus tôt. */
export const seuilSelonChoix = (nbChoix: number): number =>
  Math.min(ERREURS_AVANT_INDICE, Math.max(1, nbChoix - 2));

/** Dite lentement, pour bien entendre chaque son. */
export const lentement = (parole: Parole): Parole => ({ ...parole, lente: true });

/** Dit chaque carte qui reste en l'éclairant, puis repose la question. */
export const direLesCartes = <C>(
  cartes: readonly C[],
  erreurs: readonly C[],
  parole: (carte: C) => Parole,
  question: Parole[],
): EtapeIndice[] => [
  ...cartes
    .filter((carte) => !erreurs.includes(carte))
    .map((carte) => ({ paroles: [parole(carte)], cible: carte })),
  { paroles: question },
];

/** Compte à voix haute, un nombre par étape. La cible est le nombre atteint. */
export const compter = (depart: number, arrivee: number): EtapeIndice[] =>
  intervalle(depart, arrivee).map((n) => ({ paroles: [paroleNombre(n)], cible: n }));
