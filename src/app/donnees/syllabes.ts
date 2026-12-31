import { Parole } from '../moteur/exercice';
import { slug } from '../moteur/texte';
import { Mot, MOTS } from './mots';

/** Une syllabe à lire, avec ses deux morceaux : « ch » et « ou » font « chou ». */
export interface Syllabe {
  consonne: string;
  voyelle: string;
  texte: string;
}

const assembler = (consonnes: readonly string[], voyelles: readonly string[]): Syllabe[] =>
  consonnes.flatMap((consonne) =>
    voyelles.map((voyelle) => ({ consonne, voyelle, texte: consonne + voyelle })),
  );

/** Des consonnes dont le son dure : on peut les faire glisser vers la voyelle, « mmma ». */
const QUI_DURENT = ['l', 'm', 'r', 's', 'f', 'v', 'n'];
const CONSONNES = [...QUI_DURENT, 'j', 'p', 't', 'd', 'b'];
const VOYELLES = ['a', 'i', 'o', 'u', 'é'];

export const SYLLABES_FACILES = assembler(QUI_DURENT, VOYELLES);
export const SYLLABES_SIMPLES = assembler(CONSONNES, VOYELLES);
/** Deux lettres pour un seul son. */
export const SYLLABES_COMPLEXES = [
  ...assembler([...CONSONNES, 'ch'], ['ou', 'on', 'an', 'oi']),
  ...assembler(['ch'], VOYELLES),
];

/** La clé n'a pas d'accent : « lé » donne « syllabe-le ». */
export const paroleSyllabe = (texte: string): Parole => ({ cle: `syllabe-${slug(texte)}`, texte });

/**
 * Les mots dont la première syllabe s'écrit et se dit comme elle se lit seule. « Maison » n'y est
 * pas : ses deux premières lettres sont « ma », mais il ne commence pas par le son « ma ».
 */
const DEBUTS: Record<string, string> = {
  lapin: 'la',
  livre: 'li',
  lune: 'lu',
  lunettes: 'lu',
  moto: 'mo',
  robot: 'ro',
  robe: 'ro',
  sapin: 'sa',
  fusée: 'fu',
  vélo: 'vé',
  nuage: 'nu',
  papillon: 'pa',
  parapluie: 'pa',
  tomate: 'to',
  téléphone: 'té',
  dé: 'dé',
  bateau: 'ba',
  banane: 'ba',
  mouton: 'mou',
  souris: 'sou',
  nounours: 'nou',
  poussin: 'pou',
  poule: 'pou',
  bougie: 'bou',
  bouche: 'bou',
  panda: 'pan',
  pantalon: 'pan',
  bonbon: 'bon',
  voiture: 'voi',
  chocolat: 'cho',
  chapeau: 'cha',
};

export interface MotDebut {
  mot: Mot;
  debut: string;
}

export const MOTS_DEBUT: readonly MotDebut[] = MOTS.filter((mot) => DEBUTS[mot.mot]).map((mot) => ({
  mot,
  debut: DEBUTS[mot.mot],
}));
