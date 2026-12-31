import { Parole } from '../moteur/exercice';
import { slug } from '../moteur/texte';

export interface Forme {
  /** Avec son article : « le rond ». */
  nom: string;
  /** Le contour, au format SVG, dans un carré de 100 sur 100. */
  contour: string;
  /** Les angles possibles, en degrés, au niveau difficile. */
  angles: readonly number[];
}

const PENCHEE = [-20, -10, 10, 20];

/** De la plus connue à la moins connue : les niveaux prennent les premières. */
export const FORMES: readonly Forme[] = [
  { nom: 'le rond', contour: 'M50 8a42 42 0 1 0 .01 0Z', angles: [0] },
  { nom: 'le carré', contour: 'M14 14H86V86H14Z', angles: [-10, 10] },
  { nom: 'le triangle', contour: 'M50 12L94 88H6Z', angles: [...PENCHEE, 90, 180] },
  {
    nom: "l'étoile",
    contour: 'M50 4L62 36L96 38L69 59L79 92L50 73L21 92L31 59L4 38L38 36Z',
    angles: PENCHEE,
  },
  {
    nom: 'le cœur',
    contour: 'M50 90C-6 52 4 12 28 12C42 12 50 26 50 30C50 26 58 12 72 12C96 12 106 52 50 90Z',
    angles: PENCHEE,
  },
  { nom: 'le rectangle', contour: 'M4 26H96V74H4Z', angles: [...PENCHEE, 90] },
  { nom: "l'ovale", contour: 'M50 24C108 24 108 76 50 76C-8 76 -8 24 50 24Z', angles: [0, 20, 90] },
  { nom: 'le losange', contour: 'M50 4L84 50L50 96L16 50Z', angles: [0, 90] },
];

export const paroleForme = ({ nom }: Forme): Parole => ({
  cle: `forme-${slug(nom.replace(/^(le |l')/, ''))}`,
  texte: nom,
});

/**
 * Un carré est aussi un rectangle et un losange, et un rond ressemble à un ovale : ces formes ne
 * sont pas proposées ensemble quand le doute est possible.
 */
export const AMBIGUES: Record<string, string> = {
  'le rectangle': 'le carré',
  'le losange': 'le carré',
  'le carré': 'le losange',
  "l'ovale": 'le rond',
};
