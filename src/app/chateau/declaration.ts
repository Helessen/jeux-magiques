import { ALPHABET } from '../donnees/lettres';
import { completer } from '../exercices/prenom';
import { Hasard, melanger } from '../moteur/hasard';
import { Difficulte, Resultat } from './histoire';

/** Les règles du jeu 1 : écrire son prénom, lettre par lettre, pour déclarer l'attaque. */
export interface Declaration {
  /** Le prénom en majuscules. */
  mot: string;
  ecrit: string;
  lettres: readonly { lettre: string; prise: boolean }[];
  /** Vrai si le prénom se voit en transparence dans les cases. */
  modele: boolean;
  erreurs: number;
  /** Les erreurs faites depuis la dernière bonne lettre. */
  deSuite: number;
  aide: boolean;
}

/** Des lettres en trop, au niveau difficile. */
const LETTRES_EN_TROP = 3;
export const ERREURS_AVANT_AIDE = 2;

/** Facile : avec le modèle. Moyen : de mémoire. Difficile : de mémoire, avec des lettres en trop. */
export const creerDeclaration = (
  prenom: string,
  difficulte: Difficulte,
  hasard: Hasard = Math.random,
): Declaration => {
  const mot = prenom.toLocaleUpperCase('fr');
  const lettres = [...mot].filter((c) => /\p{L}/u.test(c));
  const sansAccent = mot.normalize('NFD');
  const enTrop =
    difficulte === 2
      ? melanger(
          ALPHABET.filter((lettre) => !sansAccent.includes(lettre)),
          hasard,
        ).slice(0, LETTRES_EN_TROP)
      : [];
  return {
    mot,
    ecrit: completer(mot, ''),
    lettres: melanger([...lettres, ...enTrop], hasard).map((lettre) => ({ lettre, prise: false })),
    modele: difficulte === 0,
    erreurs: 0,
    deSuite: 0,
    aide: false,
  };
};

export const estFinie = ({ mot, ecrit }: Declaration): boolean => ecrit === mot;

export const convientIci = ({ mot, ecrit }: Declaration, lettre: string): boolean =>
  mot[ecrit.length] === lettre;

/** Une lettre est touchée : elle se place, ou elle reste où elle est. */
export const poser = (d: Declaration, rang: number): Declaration => {
  const { lettre } = d.lettres[rang];
  if (convientIci(d, lettre)) {
    return {
      ...d,
      ecrit: completer(d.mot, d.ecrit + lettre),
      lettres: d.lettres.map((l, i) => (i === rang ? { ...l, prise: true } : l)),
      deSuite: 0,
    };
  }
  const deSuite = d.deSuite + 1;
  const aider = deSuite >= ERREURS_AVANT_AIDE;
  return {
    ...d,
    erreurs: d.erreurs + 1,
    deSuite,
    aide: d.aide || aider,
    modele: d.modele || aider,
  };
};

export const resultatPrenom = ({ mot, erreurs, aide }: Declaration): Resultat[] => [
  { notion: `le prénom ${mot}`, erreurs, aide },
];
