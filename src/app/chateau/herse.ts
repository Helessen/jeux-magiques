import { Mot, MOTS } from '../donnees/mots';
import { Hasard, melanger } from '../moteur/hasard';
import { Difficulte, Resultat } from './histoire';

/** Les règles du jeu 3 : un coup de bélier par syllabe. */
export const NB_MOTS = 3;
export const COUPS_MAX = 6;
export const ERREURS_AVANT_AIDE = 2;
/** Le plus grand nombre de syllabes, selon la difficulté. */
const SYLLABES_MAX = [2, 3, 4] as const;

export interface Essai {
  mot: Mot;
  syllabes: number;
  erreurs: number;
  aide: boolean;
}

export interface Assaut {
  essais: readonly Essai[];
  /** Le mot en cours, et aussi l'état de la herse : un mot trouvé l'abîme. */
  rang: number;
  coups: number;
}

/** Trois mots, qui n'ont jamais tous le même nombre de syllabes. */
export const creerAssaut = (difficulte: Difficulte, hasard: Hasard = Math.random): Assaut => {
  const max = SYLLABES_MAX[difficulte];
  const mots = melanger(
    MOTS.flatMap((mot) =>
      mot.syllabes !== null && mot.syllabes <= max ? [{ mot, syllabes: mot.syllabes }] : [],
    ),
    hasard,
  );
  const [premier, ...reste] = mots;
  const autre = reste.find((m) => m.syllabes !== premier.syllabes)!;
  const dernier = reste.find((m) => m !== autre)!;
  return {
    essais: melanger([premier, autre, dernier], hasard).map((m) => ({
      ...m,
      erreurs: 0,
      aide: false,
    })),
    rang: 0,
    coups: 0,
  };
};

export const estOuverte = ({ rang }: Assaut): boolean => rang === NB_MOTS;

export const frapper = (assaut: Assaut): Assaut => ({
  ...assaut,
  coups: Math.min(COUPS_MAX, assaut.coups + 1),
});

export const effacer = (assaut: Assaut): Assaut => ({ ...assaut, coups: 0 });

export const estBonCompte = ({ essais, rang, coups }: Assaut): boolean =>
  essais[rang].syllabes === coups;

/** L'enfant a fini de frapper : la herse s'abîme, ou il recommence le même mot. */
export const valider = (assaut: Assaut): Assaut => {
  if (estBonCompte(assaut)) return { ...assaut, rang: assaut.rang + 1, coups: 0 };
  return {
    ...assaut,
    coups: 0,
    essais: assaut.essais.map((essai, i) => {
      if (i !== assaut.rang) return essai;
      const erreurs = essai.erreurs + 1;
      return { ...essai, erreurs, aide: erreurs >= ERREURS_AVANT_AIDE };
    }),
  };
};

export const resultatsHerse = ({ essais }: Assaut): Resultat[] =>
  essais.map(({ mot, syllabes, erreurs, aide }) => ({
    notion: `${mot.mot} (${syllabes} ${syllabes > 1 ? 'syllabes' : 'syllabe'})`,
    erreurs,
    aide,
  }));
