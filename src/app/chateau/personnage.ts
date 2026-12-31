import { Calque, Dessin, entourer, lireDessin, nuancer, Palette, superposer } from './pixels';

/** Une possibilité à toucher : son nom est lu par les lecteurs d'écran. */
export interface Teinte {
  nom: string;
  couleur: string;
}

export const PEAUX: readonly Teinte[] = [
  { nom: 'Peau très claire', couleur: '#ffe0c8' },
  { nom: 'Peau claire', couleur: '#f6c79d' },
  { nom: 'Peau dorée', couleur: '#e0a471' },
  { nom: 'Peau mate', couleur: '#bd7d4e' },
  { nom: 'Peau brune', couleur: '#8d5635' },
  { nom: 'Peau foncée', couleur: '#5f3825' },
];

export const CHEVEUX: readonly Teinte[] = [
  { nom: 'Cheveux noirs', couleur: '#33303f' },
  { nom: 'Cheveux bruns', couleur: '#5b3a29' },
  { nom: 'Cheveux châtains', couleur: '#94602f' },
  { nom: 'Cheveux blonds', couleur: '#efc04a' },
  { nom: 'Cheveux roux', couleur: '#d9622b' },
  { nom: 'Cheveux bleus', couleur: '#3f8fe0' },
  { nom: 'Cheveux roses', couleur: '#ee7fb4' },
];

export const YEUX: readonly Teinte[] = [
  { nom: 'Yeux marron', couleur: '#7a4524' },
  { nom: 'Yeux noirs', couleur: '#2b2430' },
  { nom: 'Yeux bleus', couleur: '#2f7fd6' },
  { nom: 'Yeux verts', couleur: '#2f9150' },
  { nom: 'Yeux gris', couleur: '#77869a' },
];

export const TENUES: readonly Teinte[] = [
  { nom: 'Bleu', couleur: '#2f6fd0' },
  { nom: 'Rouge', couleur: '#d43d3d' },
  { nom: 'Vert', couleur: '#2f9150' },
  { nom: 'Violet', couleur: '#8450c4' },
  { nom: 'Orange', couleur: '#e67a1e' },
  { nom: 'Turquoise', couleur: '#189aa5' },
];

/** Chaque coiffure a une partie devant le visage et, parfois, une partie derrière le corps. */
interface Coiffure {
  nom: string;
  devant: readonly string[];
  derriere?: readonly string[];
}

const LARGEUR = 27;
const HAUTEUR = 38;
/** Les têtes nues commencent à cette rangée : la place au-dessus sert aux cheveux. */
const VIDE = '.'.repeat(LARGEUR);

/** Le haut du crâne et la frange, communs à plusieurs coiffures. */
const FRANGE = [
  VIDE,
  VIDE,
  VIDE,
  '.........hhhhhhhhh.........',
  '.......hhhiiiihhhhhh.......',
  '......hhiiiihhhhhhhhh......',
  '.....hhhiihhhhhhhhhhhh.....',
  '.....hhhhhhhhhhhhhhhhh.....',
  '.....hhhhhhhhhhhhhhhhH.....',
];

export const COIFFURES: readonly Coiffure[] = [
  {
    nom: 'Cheveux courts',
    devant: [
      ...FRANGE,
      '.....hhhHhhhhHhhhhHhhH.....',
      '.....hhH.hhH..hhH..hhH.....',
      '.....hH.............hH.....',
      '.....H...............H.....',
    ],
  },
  {
    nom: 'Cheveux en bataille',
    devant: [
      '..........h....h...........',
      '......h..hhh..hhh..h.......',
      '......hh.hihhhhhhhhh..h....',
      '.......hhiiihhhhhhhhhhh....',
      '....hhhhiiihhhhhhhhhhh.....',
      '.....hhhiihhhhhhhhhhhhhh...',
      '....hhhhhhhhhhhhhhhhhhh....',
      '...hhhhhhhhhhhhhhhhhhhh....',
      '.....hhhhhHhhhhhHhhhhhH....',
      '....hhhHhH.hhhH..hhHhhHH...',
      '.....hH.....H.....H.hH.....',
      '.....H...............H.....',
    ],
  },
  {
    nom: 'Cheveux longs',
    devant: [
      ...FRANGE,
      '.....hhhhhhhhhHhhhhhhH.....',
      '....hhhhhhhHH....HhhhhH....',
      '....hhhhH..........HhhH....',
      '....hhhH............hhH....',
      '....hhH.............hhH....',
      '....hhH.............hhH....',
      '....hhH.............hhH....',
      '....hhH.............hhH....',
      '....hhH.............hhH....',
      '....hhHH...........HhhH....',
      '....hhhH...........HhhH....',
      '....hhH.............hhH....',
      '....hhH.............hhH....',
      '.....H...............H.....',
    ],
    derriere: [
      ...Array(9).fill(VIDE),
      ...Array(13).fill('....HHHHHHHHHHHHHHHHHHH....'),
      '.....HHHHHHHHHHHHHHHHH.....',
    ],
  },
  {
    nom: 'Couettes',
    devant: [
      ...FRANGE.slice(0, 7),
      '...rrhhhhhhhhhhhhhhhhhrr...',
      '..hhrhhhhhhhhhhhhhhhhhrhh..',
      '.hhihhhhhhhHhhhHhhhhhHhhhH.',
      '.hihh.hhhH...H...HhhH.hhhH.',
      '.hihh..H...........H..hhhH.',
      '.hhhH.................hhhH.',
      '.hhhH.................hhHH.',
      '..hhH.................hhH..',
      '..hH...................hH..',
      '..H.....................H..',
    ],
  },
  {
    nom: 'Tresses',
    devant: [
      ...FRANGE,
      '.....hhhhhhhH.HhhhhhhH.....',
      '....hhhhhH.......HhhhhH....',
      '...hihH.............hihH...',
      '...hihH.............hihH...',
      '....hH...............hH....',
      '...hihH.............hihH...',
      '....hH...............hH....',
      '...hihH.............hihH...',
      '....hH...............hH....',
      '...hihH.............hihH...',
      '....hH...............hH....',
      '...hihH.............hihH...',
      '...rrrr.............rrrr...',
      '...hihH.............hihH...',
      '.....H...............H.....',
    ],
  },
  {
    nom: 'Cheveux bouclés',
    devant: [
      '..........hhhhhhh..........',
      '.......hhhiihhhihhhh.......',
      '.....hhhihhhhihhhhhhhh.....',
      '....hihhhhHhhhhhHhhhihh....',
      '...hihhHhhhhihhhhhhHhhhh...',
      '...hhhhhhihhhhhhihhhhhhH...',
      '..hihhhhhhhhHhhhhhhhhihhH..',
      '..hhhHhhihhhhhhhhihhHhhhH..',
      '..hhhhhhhhHhhhHhhhhhhhhHH..',
      '..hhihhhH.hhH..hhHhhhihhH..',
      '..hhhhH...........HhhhhHH..',
      '..hhhH.............HhhhH...',
      '...hhH..............hhHH...',
      '...hhH..............hhH....',
      '....H................H.....',
    ],
  },
  {
    nom: 'Cheveux très courts',
    devant: [
      ...FRANGE.slice(0, 4),
      '.......hhhhhhhhhhhhh.......',
      '......hhhihihihhhhhhh......',
      '.....hhihihihhhhhhhhhh.....',
      '.....hhhhhhhhhhhhhhhhH.....',
      '.....hhHHHHHHHHHHHHHhH.....',
      '.....hH.............hH.....',
      '.....H...............H.....',
    ],
  },
];

/** Dessinés en blanc : la couleur vient de la tenue. Sept pixels sur sept. */
export const EMBLEMES: readonly { nom: string; dessin: readonly string[] }[] = [
  {
    nom: 'Étoile',
    dessin: ['...e...', '...e...', 'eeeeeee', '.eeeee.', '..eee..', '.ee.ee.', '.e...e.'],
  },
  {
    nom: 'Cœur',
    dessin: ['.......', '.ee.ee.', 'eeeeeee', 'eeeeeee', '.eeeee.', '..eee..', '...e...'],
  },
  {
    nom: 'Éclair',
    dessin: ['...eee.', '..eee..', '.eee...', '.eeeee.', '...ee..', '..ee...', '..e....'],
  },
  {
    nom: 'Lune',
    dessin: ['..eee..', '.eee...', 'eee....', 'eee....', 'eee...e', '.eeeee.', '..eee..'],
  },
  {
    nom: 'Couronne',
    dessin: ['.......', 'e..e..e', 'ee.e.ee', 'eeeeeee', 'eeeeeee', 'eEeEeEe', 'eeeeeee'],
  },
  {
    nom: 'Fleur',
    dessin: ['.ee.ee.', 'eeeeeee', 'eeEEEee', '.eEEEe.', 'eeEEEee', 'eeeeeee', '.ee.ee.'],
  },
];

/** L'image de l'enfant : pour chaque partie, le rang choisi dans sa liste. */
export interface Personnage {
  peau: number;
  coiffure: number;
  cheveux: number;
  yeux: number;
  lunettes: boolean;
  /** La couleur du tabard, et celle de la cape. */
  tenue: number;
  /** Sur le tabard, le bouclier et le drapeau. */
  embleme: number;
  /** La couleur du bouclier. */
  bouclier: number;
}

/**
 * Ce que tient le personnage. Un mouvement s'anime en trois images, comme dans les vieux jeux :
 * « garde », puis « elan », puis « cri », l'épée levée.
 */
export type Pose = 'arc' | 'garde' | 'elan' | 'cri';
export const CRI: readonly Pose[] = ['garde', 'elan', 'cri'];

export const PERSONNAGE_DE_DEPART: Personnage = {
  peau: 1,
  coiffure: 0,
  cheveux: 2,
  yeux: 0,
  lunettes: false,
  tenue: 0,
  embleme: 0,
  bouclier: 1,
};

const CORPS = [
  ...Array(5).fill(VIDE),
  '........sssssssssss........',
  '.......sssssssssssss.......',
  '......sssssssssssssss......',
  '......sssssssssssssss......',
  '......sssssssssssssss......',
  '......sssssssssssssss......',
  '......sskkssssssskkss......',
  '.....sswkwssssssskwwss.....',
  '.....sswyysssssssyywss.....',
  '......swyysssssssyyws......',
  '......sccssmsssmssccs......',
  '......SsssssmmmsssssS......',
  '.......SSsssssssssSS.......',
  '.........SSSSSSSSS.........',
  '........tttlllllttt........',
  '......ttttttttttttttt......',
  '.....tttttttttttttttttt....',
  '....ttTtttttttttttttTtt....',
  '....ttTtttttttttttttTtt....',
  '....tTTtttttttttttttTTt....',
  '....ssTtttttttttttttTss....',
  '....sSTTtttttttttttTTsS....',
  '.......TTtttttttttTT.......',
  '.......bbbbbggbbbbbb.......',
  '.......tttttTtttttTT.......',
  '......ttttttTttttttTT......',
  '......TTTTTTTTTTTTTTT......',
  '........pppp...pppp........',
  '........pppp...pppp........',
  '.......ffffp...pffff.......',
  '.......fffff...fffff.......',
  '......ffffff...ffffff......',
  VIDE,
];

const CAPE = [
  ...Array(20).fill(VIDE),
  '......aaaaaaaaaaaaaaa......',
  '.....aaaaaaaaaaaaaaaaa.....',
  '....aaaaaaaaaaaaaaaaaaa....',
  '....aaaaaaaaaaaaaaaaaaa....',
  '...aaaaaaaaaaaaaaaaaaaaa...',
  '...aaaaaaaaaaaaaaaaaaaaa...',
  '...aaaaaaaaaaaaaaaaaaaaa...',
  '...aaaaaaaaaaaaaaaaaaaaa...',
  '...aaaaaaaaaaaaaaaaaaaaa...',
  '..aaaaaaaaaaaaaaaaaaaaaaa..',
  '..aaaaaaaaaaaaaaaaaaaaaaa..',
  '..aaaaaaaaaaaaaaaaaaaaaaa..',
  '..aAaaaAaaaaaaaaaaaAaaaAa..',
  '...A...A...........A...A...',
];

const LUNETTES = [
  '.nnnnn...nnnnn.',
  'nn...nnnnn...nn',
  '.n...n...n...n.',
  '.n...n...n...n.',
  '.nnnnn...nnnnn.',
];

const paletteDe = (p: Personnage): Palette => {
  const [peau, cheveux] = [PEAUX[p.peau].couleur, CHEVEUX[p.cheveux].couleur];
  const [yeux, tenue] = [YEUX[p.yeux].couleur, TENUES[p.tenue].couleur];
  const bouclier = TENUES[p.bouclier].couleur;
  return {
    s: peau,
    S: nuancer(peau, -0.2),
    c: melangerRose(peau),
    m: nuancer(peau, -0.5),
    k: '#2b1d2e',
    w: '#ffffff',
    y: yeux,
    h: cheveux,
    H: nuancer(cheveux, -0.28),
    i: nuancer(cheveux, 0.28),
    r: tenue,
    t: tenue,
    T: nuancer(tenue, -0.25),
    l: nuancer(tenue, 0.45),
    a: nuancer(tenue, -0.42),
    A: nuancer(tenue, -0.55),
    e: '#fff3b8',
    E: '#ffd43b',
    b: '#6b4226',
    g: '#ffd43b',
    p: '#5a5470',
    f: '#6b4226',
    n: '#2b1d2e',
    q: '#aab4c6',
    Q: '#7f8ba1',
    u: bouclier,
    U: nuancer(bouclier, -0.25),
    v: '#eef3fa',
    o: '#ffd43b',
  };
};

/** Des joues un peu plus roses que la peau, quelle que soit sa couleur. */
const melangerRose = (peau: string): string => {
  const rose = [235, 95, 95];
  const valeurs = [1, 3, 5].map((i, n) =>
    Math.round(parseInt(peau.slice(i, i + 2), 16) * 0.72 + rose[n] * 0.28),
  );
  return `#${valeurs.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

export const dessinerEmbleme = (rang: number): Dessin =>
  lireDessin(EMBLEMES[rang].dessin, { e: '#fff3b8', E: '#ffd43b' });

/** Sous le tabard, les manches sont en cotte de mailles. */
const MANCHES: Readonly<Record<string, string>> = { t: 'q', T: 'Q' };
const DEBUT_MANCHES = 20;
const TENUE_DE_COMBAT = CORPS.map((rangee, y) =>
  y < DEBUT_MANCHES || y > 27
    ? rangee
    : [...rangee].map((c, x) => (x < 7 || x > 19 ? (MANCHES[c] ?? c) : c)).join(''),
);
/** Le même corps, sans le bras qui tient l'épée : il est redessiné selon la pose. */
const SANS_BRAS = TENUE_DE_COMBAT.map((rangee, y) =>
  y < 22 || y > 27 ? rangee : rangee.slice(0, 20) + '.'.repeat(LARGEUR - 20),
);

const BOUCLIER = [
  'vvvvvvvvvvv',
  'vuuuuuuuuUv',
  'vuuuuuuuuUv',
  'vuuuuuuuuUv',
  'vuuuuuuuuUv',
  'vuuuuuuuuUv',
  'vuuuuuuuuUv',
  'vuuuuuuuuUv',
  'vuuuuuuuuUv',
  '.vuuuuuuUv.',
  '.vuuuuuuUv.',
  '..vuuuuUv..',
  '...vvUvv...',
  '....vvv....',
];

const EPEE = ['..v..', ...Array(13).fill('.vvQ.'), 'ooooo', '..b..', '..b..', '..o..'];

/** L'épée penchée, pendant l'élan. */
const EPEE_PENCHEE = Array.from({ length: 17 }, (_, y) => {
  const rangee = new Array<string>(18).fill('.');
  const x = 16 - y;
  if (y < 12) {
    rangee[x] = 'v';
    rangee[x + 1] = 'Q';
    if (y > 0) rangee[x - 1] = 'v';
  } else {
    rangee[x] = 'b';
    rangee[x + 1] = 'b';
  }
  if (y === 12) for (const dx of [-2, -1, 0, 1, 2]) rangee[x + dx] = 'o';
  return rangee.join('');
});

/** Le bras et l'épée de chaque pose, placés par rapport au corps. */
const BRAS: Readonly<
  Record<Exclude<Pose, 'arc'>, readonly { rangees: readonly string[]; x: number; y: number }[]>
> = {
  garde: [
    { rangees: EPEE, x: 21, y: 11 },
    { rangees: ['qq..', 'qqq.', 'Qqq.', '.Qqq', '.sss', '.ssS'], x: 20, y: 22 },
  ],
  elan: [
    { rangees: EPEE_PENCHEE, x: 21, y: 8 },
    { rangees: ['qqqqss', 'qqqqss', 'QQQQsS'], x: 20, y: 21 },
  ],
  cri: [
    { rangees: EPEE, x: 23, y: -5 },
    {
      rangees: [
        '....sss',
        '....ssS',
        '....qqq',
        '....qqQ',
        '...qqqQ',
        '...qqqQ',
        '..qqqQ.',
        '.qqqqQ.',
        'qqqqQ..',
        'qqqQ...',
        'qqQ....',
      ],
      x: 19,
      y: 11,
    },
  ],
};

/** La place autour du corps pour le bouclier, à gauche, et l'épée, à droite et au-dessus. */
export const MARGE_ARMES = { x: 6, y: 8 };
const LARGEUR_ARME = LARGEUR + 19;

/** Le personnage entier, de face. */
export const dessinerPersonnage = (p: Personnage, pose: Pose = 'arc'): Dessin => {
  const palette = paletteDe(p);
  const lire = (rangees: readonly string[]) => lireDessin(rangees, palette);
  const { devant, derriere } = COIFFURES[p.coiffure];
  const corps = [
    { dessin: lire(CAPE) },
    ...(derriere ? [{ dessin: lire(derriere) }] : []),
    { dessin: lire(pose === 'arc' ? TENUE_DE_COMBAT : SANS_BRAS) },
    { dessin: lire(EMBLEMES[p.embleme].dessin), x: 10, y: 20 },
    ...(p.lunettes ? [{ dessin: lire(LUNETTES), x: 6, y: 10 }] : []),
    { dessin: lire(devant) },
  ];
  const entier = entourer(superposer(LARGEUR, HAUTEUR, corps));
  if (pose === 'arc') return entier;
  // Les armes ont leur propre contour, pour rester lisibles devant le corps
  const poser = (rangees: readonly string[], x: number, y: number): Calque => {
    const dessin = superposer(rangees[0].length + 2, rangees.length + 2, [
      { dessin: lire(rangees), x: 1, y: 1 },
    ]);
    return { dessin: entourer(dessin), x: x - 1 + MARGE_ARMES.x, y: y - 1 + MARGE_ARMES.y };
  };
  return superposer(LARGEUR_ARME, HAUTEUR + MARGE_ARMES.y, [
    { dessin: entier, ...MARGE_ARMES },
    ...BRAS[pose].map(({ rangees, x, y }) => poser(rangees, x, y)),
    poser(BOUCLIER, -4, 20),
    {
      dessin: lire(EMBLEMES[p.embleme].dessin),
      x: MARGE_ARMES.x - 2,
      y: MARGE_ARMES.y + 21,
    },
  ]);
};

/** Une épée ou un bouclier seuls, pour les prendre et les compter. */
export const dessinerArme = (p: Personnage, epee: boolean): Dessin => {
  const palette = paletteDe(p);
  const rangees = epee ? EPEE : BOUCLIER;
  const arme = [{ dessin: lireDessin(rangees, palette), x: epee ? 5 : 2, y: epee ? 1 : 3 }];
  const embleme = { dessin: lireDessin(EMBLEMES[p.embleme].dessin, palette), x: 4, y: 4 };
  return entourer(superposer(15, 20, epee ? arme : [...arme, embleme]));
};
