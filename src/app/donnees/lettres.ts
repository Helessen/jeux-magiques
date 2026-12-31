import { Parole } from '../moteur/exercice';

export const ALPHABET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

/** Comment se dit chaque lettre, écrit pour la synthèse vocale. */
const NOMS: Record<string, string> = {
  A: 'a',
  B: 'bé',
  C: 'cé',
  D: 'dé',
  E: 'e',
  F: 'effe',
  G: 'gé',
  H: 'hache',
  I: 'i',
  J: 'ji',
  K: 'ka',
  L: 'elle',
  M: 'emme',
  N: 'enne',
  O: 'o',
  P: 'pé',
  Q: 'ku',
  R: 'erre',
  S: 'esse',
  T: 'té',
  U: 'u',
  V: 'vé',
  W: 'double vé',
  X: 'ixe',
  Y: 'i grec',
  Z: 'zède',
  É: 'é',
  È: 'è',
  Ê: 'ê',
  Œ: "e dans l'o",
  Æ: "e dans l'a",
};

/** Les accents, tels qu'Unicode les sépare de leur lettre : « É » devient « E » suivi d'un signe. */
const ACCENTS: Record<string, { cle: string; nom: string }> = {
  '\u0301': { cle: 'aigu', nom: 'accent aigu' },
  '\u0300': { cle: 'grave', nom: 'accent grave' },
  '\u0302': { cle: 'circonflexe', nom: 'accent circonflexe' },
  '\u0308': { cle: 'trema', nom: 'tréma' },
  '\u0327': { cle: 'cedille', nom: 'cédille' },
  '\u0303': { cle: 'tilde', nom: 'tilde' },
};

/** Les enregistrements des lettres accentuées ont un nom sans accent : « lettre-e-aigu ». */
export const paroleLettre = (lettre: string): Parole => {
  const [base, signe] = lettre.normalize('NFD');
  const accent = ACCENTS[signe];
  return accent
    ? {
        cle: `lettre-${base.toLowerCase()}-${accent.cle}`,
        texte: NOMS[lettre] ?? `${NOMS[base] ?? base} ${accent.nom}`,
      }
    : { cle: `lettre-${lettre.toLowerCase()}`, texte: NOMS[lettre] ?? lettre };
};
