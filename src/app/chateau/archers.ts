import { Hasard, melanger } from '../moteur/hasard';
import { Difficulte, Resultat } from './histoire';

/** Les règles de l'épreuve des archers. Rien ici ne connaît l'écran : tout se teste sans lui. */
export const NB_ARCHERS = 3;
export const NB_FLECHES = 5;
/** Un ami en apporte quand il n'y en a plus : l'enfant ne perd jamais, mais on sait qu'il a été aidé. */
export const FLECHES_DE_SECOURS = 3;

/**
 * Seulement les lettres dont la minuscule a une autre forme : C et c, O et o se trouveraient sans
 * connaître les lettres. Avec chacune, les minuscules que les enfants confondent souvent.
 */
export const CONFUSIONS: Readonly<Record<string, string>> = {
  A: 'eod',
  B: 'dpq',
  D: 'bpq',
  E: 'aco',
  F: 'tjl',
  G: 'qpj',
  H: 'nbk',
  I: 'ljt',
  J: 'igt',
  L: 'itf',
  M: 'nwu',
  N: 'mur',
  P: 'qbd',
  Q: 'pgd',
  R: 'nvs',
  T: 'flj',
};

export interface Archer {
  /** En majuscule, sur son panneau. */
  lettre: string;
  touche: boolean;
  /** Les minuscules déjà essayées sur lui, par erreur. */
  essais: readonly string[];
  /** Vrai si l'enfant a eu besoin de l'aide pour lui. */
  aide: boolean;
}

export interface Manche {
  archers: readonly Archer[];
  /** Les minuscules proposées, dont certaines en trop. */
  choix: readonly string[];
  fleches: number;
}

/** Facile : peu de lettres, bien différentes. Ensuite, des lettres que l'on confond souvent. */
const NB_CHOIX = [4, 6, 8] as const;

export const creerManche = (difficulte: Difficulte = 1, hasard: Hasard = Math.random): Manche => {
  const lettres = melanger(Object.keys(CONFUSIONS), hasard).slice(0, NB_ARCHERS);
  const bonnes = lettres.map((lettre) => lettre.toLowerCase());
  // Une confusion par lettre d'abord : chaque archer a ainsi son piège
  const confusions = [0, 1, 2].flatMap((rang) => lettres.map((lettre) => CONFUSIONS[lettre][rang]));
  const autres = melanger(Object.keys(CONFUSIONS), hasard).map((lettre) => lettre.toLowerCase());
  const candidats =
    difficulte === 0
      ? autres.filter((lettre) => !confusions.includes(lettre))
      : [...confusions, ...autres];
  const pieges = [...new Set(candidats)].filter((lettre) => !bonnes.includes(lettre));
  return {
    archers: lettres.map((lettre) => ({ lettre, touche: false, essais: [], aide: false })),
    choix: melanger([...bonnes, ...pieges.slice(0, NB_CHOIX[difficulte] - NB_ARCHERS)], hasard),
    fleches: NB_FLECHES,
  };
};

export const estJuste = (manche: Manche, cible: number, minuscule: string): boolean =>
  manche.archers[cible].lettre.toLowerCase() === minuscule;

/** Une flèche part, avec une minuscule, vers un archer. */
export const tirer = (manche: Manche, cible: number, minuscule: string): Manche => {
  const juste = estJuste(manche, cible, minuscule);
  return {
    ...manche,
    fleches: manche.fleches - 1,
    archers: manche.archers.map((archer, i) => {
      if (i !== cible) return archer;
      return juste
        ? { ...archer, touche: true }
        : { ...archer, essais: [...archer.essais, minuscule] };
    }),
  };
};

export const estGagnee = ({ archers }: Manche): boolean => archers.every((a) => a.touche);

/** L'archer à viser ensuite : le premier qui est encore debout, ou -1. */
export const prochaineCible = ({ archers }: Manche): number => archers.findIndex((a) => !a.touche);

/** Des flèches en plus, avec un indice : la minuscule s'écrit à côté de chaque majuscule restante. */
export const secourir = (manche: Manche): Manche => ({
  ...manche,
  fleches: FLECHES_DE_SECOURS,
  archers: manche.archers.map((a) => (a.touche ? a : { ...a, aide: true })),
});

export const resultats = ({ archers }: Manche): Resultat[] =>
  archers.map(({ lettre, essais, aide }) => ({
    notion: `la lettre ${lettre}`,
    erreurs: essais.length,
    aide,
  }));
