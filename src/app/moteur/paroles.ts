import { Parole } from './exercice';

const NOMBRES = [
  'zéro',
  'un',
  'deux',
  'trois',
  'quatre',
  'cinq',
  'six',
  'sept',
  'huit',
  'neuf',
  'dix',
  'onze',
  'douze',
  'treize',
  'quatorze',
  'quinze',
  'seize',
  'dix-sept',
  'dix-huit',
  'dix-neuf',
  'vingt',
];

export const paroleNombre = (n: number): Parole => ({
  cle: `nombre-${n}`,
  texte: NOMBRES[n] ?? String(n),
});

/** Phrases communes à plusieurs jeux. */
export const ESSAIE_ENCORE: Parole = { cle: 'essaie-encore', texte: 'Essaie encore !' };
export const NON: Parole = { cle: 'non', texte: 'Non,' };
export const NON_CA_CEST: Parole = { cle: 'non-ca-cest', texte: "Non, ça c'est" };
export const NON_CEST_LE: Parole = { cle: 'non-cest-le', texte: "Non, ça c'est le" };
export const CE_NEST_PAS: Parole = { cle: 'ce-nest-pas', texte: "Non, ce n'est pas" };
export const ET: Parole = { cle: 'et', texte: 'et' };
export const CA_FAIT: Parole = { cle: 'ca-fait', texte: 'ça fait' };
export const COMPTONS: Parole = { cle: 'comptons-ensemble', texte: 'Comptons ensemble !' };
export const ECOUTE_LENTEMENT: Parole = {
  cle: 'ecoute-lentement',
  texte: 'Écoute, je le dis lentement :',
};

export const BRAVOS: readonly Parole[] = [
  { cle: 'bravo-1', texte: 'Bravo !' },
  { cle: 'bravo-2', texte: 'Super !' },
  { cle: 'bravo-3', texte: 'Génial !' },
  { cle: 'bravo-4', texte: 'Bien joué !' },
];

/** Le bilan : « Bien joué ! Tu as trouvé huit du premier coup ! » */
export const FIN_SUPER: Parole = { cle: 'fin-super', texte: 'Super champion !' };
export const FIN_BIEN: Parole = { cle: 'fin-bien', texte: 'Bien joué !' };
export const FIN_CONTINUE: Parole = { cle: 'fin-continue', texte: 'Continue, tu progresses !' };
export const TU_AS_TROUVE: Parole = { cle: 'tu-as-trouve', texte: 'Tu as trouvé' };
export const DU_PREMIER_COUP: Parole = { cle: 'du-premier-coup', texte: 'du premier coup !' };

/** Tout ce que plusieurs jeux peuvent dire. */
export const PAROLES_COMMUNES: readonly Parole[] = [
  ...BRAVOS,
  FIN_SUPER,
  FIN_BIEN,
  FIN_CONTINUE,
  TU_AS_TROUVE,
  DU_PREMIER_COUP,
  ESSAIE_ENCORE,
  NON,
  NON_CA_CEST,
  NON_CEST_LE,
  CE_NEST_PAS,
  ET,
  CA_FAIT,
  COMPTONS,
  ECOUTE_LENTEMENT,
  ...NOMBRES.map((_, n) => paroleNombre(n)),
];
