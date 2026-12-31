import { lireJour } from './dates';

/** Une observation écrite par l'adulte sur un enfant. L'enfant ne la voit jamais. */
export interface Note {
  id: string;
  profil: string;
  /** Le jour observé, « 2026-12-29 ». L'adulte peut écrire sa note plus tard. */
  date: string;
  texte: string;
  /** Les moments où elle a été écrite puis modifiée, en millisecondes. */
  creee: number;
  modifiee?: number;
}

export const LONGUEUR_NOTE = 1000;

/** Le texte sans espaces inutiles autour, ou null s'il est vide ou trop long. */
export const lireTexteNote = (saisie: string): string | null => {
  const texte = saisie.normalize('NFC').replace(/\r\n?/g, '\n').trim();
  return texte && texte.length <= LONGUEUR_NOTE ? texte : null;
};

/** La date d'une note, ou null si elle n'existe pas ou n'est pas encore arrivée. */
export const lireDateNote = (saisie: string, aujourdHui: string): string | null => {
  const date = lireJour(saisie);
  return date && date <= aujourdHui ? date : null;
};

/** De la plus ancienne à la plus récente. Le même jour, dans l'ordre où elles ont été écrites. */
export const trierNotes = (notes: readonly Note[]): Note[] =>
  [...notes].sort((a, b) => a.date.localeCompare(b.date) || a.creee - b.creee);

/** Le dernier moment où la note a changé : entre deux copies, la plus récente l'emporte. */
export const derniereVersion = ({ creee, modifiee }: Note): number => modifiee ?? creee;
