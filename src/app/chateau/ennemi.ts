import { Dessin, entourer, lireDessin, nuancer, Palette, superposer } from './pixels';

/** Les archers du château : un casque, une grosse moustache, et rien de méchant. */
const PALETTE: Palette = {
  s: '#f0c096',
  S: '#cf9468',
  c: '#ea9a86',
  k: '#2b1d2e',
  w: '#ffffff',
  g: '#b9c3d3',
  G: '#7f8ba1',
  L: '#eef3fa',
  o: '#ffd43b',
  n: '#e59a72',
  a: '#a9713f',
  f: '#fff8e6',
};

const BUSTE = [
  '.........G.........',
  '........gLg........',
  '......ggLLggg......',
  '.....ggLLggggG.....',
  '....ggLLgggggGG....',
  '....ggLggggggGG....',
  '..GGGGGGGGGGGGGGG..',
  '....sssssssssss....',
  '....sssssssssss....',
  '....sssssssssss....',
  '....cssssnssscs....',
  '....ssssnnnssss....',
  '....SsssssssssS....',
  '.....SsssssssS.....',
  '...tttttttttttttt..',
  '..tttttTTTTTtttttt.',
  '.tttttttttttttttttt',
  '.tTttttttottttttTtt',
  '.tTtttttoootttttTtt',
  '.tTttttttottttttTtt',
  '.TTtttttttttttttTTt',
  '.ssttttttttttttttss',
  '.ssTTTTTTTTTTTTTTss',
];

const ARC = [
  '...aa',
  '..aaf',
  '.aa.f',
  '.a..f',
  'aa..f',
  'a...f',
  'aa.ss',
  'oo.sS',
  'oo.ss',
  'aa.sS',
  'a...f',
  'aa..f',
  '.a..f',
  '.aa.f',
  '..aaf',
];

const YEUX = {
  calme: ['kw...kw', 'kk...kk'],
  surpris: ['wwk.kww', 'www.www'],
};

const MOUSTACHES: readonly (readonly string[])[] = [
  ['.mmm.mmm.', 'mmmmmmmmm', 'm.......m'],
  ['m.......m', 'mmm...mmm', '.mmmmmmm.'],
  ['..mm.mm..', '..mmmmm..', '...mmm...'],
];
const POILS = ['#4a3020', '#d0742c', '#77706c'];

export const LARGEUR_ENNEMI = 27;

export const dessinerEnnemi = (rang: number, touche: boolean, couleur: string): Dessin => {
  const palette = { ...PALETTE, t: couleur, T: nuancer(couleur, -0.25) };
  const poils = { m: POILS[rang % POILS.length] };
  return entourer(
    superposer(LARGEUR_ENNEMI, BUSTE.length + 1, [
      { dessin: lireDessin(BUSTE, palette), x: 4, y: 1 },
      { dessin: lireDessin(touche ? YEUX.surpris : YEUX.calme, PALETTE), x: 10, y: 9 },
      { dessin: lireDessin(MOUSTACHES[rang % MOUSTACHES.length], poils), x: 9, y: 12 },
      { dessin: lireDessin(ARC, PALETTE), x: 1, y: 7 },
    ]),
  );
};
