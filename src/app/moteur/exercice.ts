import { Classe } from './classe';
import { Hasard } from './hasard';
import { Indice } from './indice';

/**
 * Un morceau de phrase à dire. La clé est le nom de l'enregistrement (sons/<clé>.mp3) ;
 * le texte est lu par la synthèse vocale quand cet enregistrement n'existe pas.
 */
export interface Parole {
  cle: string;
  texte: string;
  /** À dire lentement, pour aider l'enfant à entendre chaque son. */
  lente?: boolean;
  /** Un son fourni avec l'application, comme un cri d'animal : le parent n'a pas à l'enregistrer. */
  fichier?: string;
  /** Après une réponse, ce qui s'éclaire à l'écran seulement pendant cette parole. */
  cible?: unknown;
}

export interface Consigne {
  ecrite: string;
  parlee: Parole[];
}

export interface Correction {
  juste: boolean;
  paroles: Parole[];
}

export interface Niveau {
  nom: string;
  /** Vrai s'il n'y a que deux réponses possibles : on y réussit une fois sur deux par hasard. */
  deuxChoix?: boolean;
  /** Les classes à qui ce niveau est réservé. Sans précision, il convient à toutes. */
  classes?: readonly Classe[];
}

/** Une variante du jeu, au choix : « le son du début » ou « les rimes », par exemple. */
export interface Mode {
  nom: string;
  /** Remplace le nombre de questions du jeu, si le mode a peu de contenu. */
  nbQuestions?: number;
  /**
   * Vrai pour la façon de jouer qui existait avant que le jeu en ait plusieurs. Ses parties restent
   * enregistrées sans nom de mode, à la suite des anciennes.
   */
  dOrigine?: boolean;
  /** Vrai pour le mode le plus simple du jeu, à proposer à un enfant qui bloque. */
  simple?: boolean;
}

/** Pour les jeux qui n'ont qu'une seule façon de jouer. */
export const MODE_UNIQUE: Mode = { nom: 'Normal', dOrigine: true };

/** Le nom du mode dans une partie enregistrée, ou null s'il n'a pas à être précisé. */
export const modeEnregistre = ({ nom, dOrigine }: Mode): string | null => (dOrigine ? null : nom);

/** Ce que l'on choisit avant de jouer. */
export interface Reglages<N extends Niveau = Niveau, M extends Mode = Mode> {
  niveau: N;
  mode: M;
  /** Le prénom de l'enfant qui joue, pour les jeux qui s'en servent. */
  prenom?: string;
}

/**
 * Le contrat que chaque jeu remplit. Un jeu ne connaît ni l'écran, ni la voix, ni le score.
 *
 * Q : les données d'une question
 * R : la forme de la réponse de l'enfant
 * N : les réglages d'un niveau
 * M : les réglages d'un mode
 */
export interface Exercice<
  Q = unknown,
  R = unknown,
  N extends Niveau = Niveau,
  M extends Mode = Mode,
> {
  readonly id: string;
  readonly titre: string;
  readonly emoji: string;
  readonly categorie: 'lecture' | 'maths';
  /** Les classes où ce jeu est le plus utile. Sans précision, il convient à toutes. */
  readonly classes?: readonly Classe[];
  /** Explication destinée au parent. */
  readonly aide: string;
  /** Du plus facile au plus difficile. */
  readonly niveaux: readonly N[];
  /** Pour le niveau automatique : à augmenter si l'on peut souvent réussir par hasard. */
  readonly reussitesPourMonter?: number;
  readonly modes: readonly M[];
  readonly nbQuestions: number;
  /** Tout ce que le jeu peut dire, en plus des paroles communes : le parent peut l'enregistrer. */
  readonly paroles: readonly Parole[];
  /** Ce que le jeu dit en plus pour un enfant, s'il utilise son prénom. */
  parolesPour?(prenom: string): Parole[];

  /** Prépare une partie et renvoie la fonction qui produit les questions une par une. */
  creerGenerateur(reglages: Reglages<N, M>, hasard: Hasard): () => Q;
  /**
   * Vrai si la question suivante continue celle-ci : ranger plusieurs images dans les mêmes boîtes,
   * par exemple. Ni le niveau ni une révision ne changent alors avant la fin de la série.
   */
  serieEnCours?(question: Q): boolean;
  consigne(question: Q): Consigne;
  /** Ce que l'enfant doit faire avant de pouvoir répondre, ou null : écouter, regarder… */
  preparation?(question: Q): Consigne | null;
  /** Ce que la question fait travailler, pour le suivi : « la lettre B », « 7 points ». */
  notion(question: Q): string;
  corriger(question: Q, reponse: R): Correction;
  /** L'aide donnée après plusieurs erreurs. Elle met sur la voie, sans donner la réponse si possible. */
  indice?(question: Q, erreurs: readonly R[]): Indice;
  /** Le nombre d'erreurs avant cette aide. Deux, sans précision. */
  seuilIndice?(question: Q): number;
}
