import { Mot, MOTS, paroleMot, paroleNom } from '../donnees/mots';
import { debutSimple, memePremiereSyllabe } from '../donnees/premier-son';
import { Exercice, Mode, Niveau, Parole } from '../moteur/exercice';
import { creerPioche, Hasard, melanger } from '../moteur/hasard';
import { lentement, seuilSelonChoix } from '../moteur/indice';
import { ECOUTE_LENTEMENT, ESSAIE_ENCORE } from '../moteur/paroles';
import { slug } from '../moteur/texte';
import { sonsProches } from './cartes-mots';

const PHRASES = {
  ecouteLesBoites: {
    cle: 'ecoute-les-boites',
    texte: 'Touche les haut-parleurs pour écouter le son de chaque boîte.',
  },
  dansQuelleBoite: { cle: 'dans-quelle-boite', texte: 'Dans quelle boîte faut-il ranger' },
  pasCetteBoite: { cle: 'pas-cette-boite', texte: "Non, dans cette boîte, c'est le son" },
  commenceParLeSon: { cle: 'commence-par-le-son', texte: 'commence par le son' },
  ceSonSecrit: { cle: 'ce-son-secrit', texte: "Ce son, on l'écrit avec cette lettre." },
};

interface NiveauLettreSon extends Niveau {
  nbBoites: number;
  /** Deux sons faciles à confondre, comme « p » et « b », sont côte à côte. */
  sonsProches: boolean;
}

interface ModeLettreSon extends Mode {
  /** Vrai si les boîtes portent leur lettre, faux si l'enfant n'a que ses oreilles. */
  avecLettres: boolean;
}

export interface Boite {
  lettre: string;
  /** Les images déjà rangées. */
  images: readonly Mot[];
  /** Vrai quand il n'y a plus rien à y ranger : l'enfant découvre alors sa lettre. */
  remplie: boolean;
}

/** Une image à ranger. Les questions se suivent jusqu'à ce que toutes les boîtes soient remplies. */
export interface QuestionLettreSon {
  image: Mot;
  boites: readonly Boite[];
  avecLettres: boolean;
  /** Vrai si l'enfant doit d'abord écouter chaque boîte, pour ne pas ranger au hasard. */
  aEcouter: boolean;
  /** La place de cette image dans la série, à partir de 0. */
  rang: number;
  /** Vrai si l'image est la dernière de sa boîte. */
  finitLaBoite: boolean;
}

/** Le nombre d'images d'une série, le même à tous les niveaux : une partie contient deux séries. */
export const IMAGES_PAR_SERIE = 6;

/** Lettres au son régulier (pas de C, G, E, U…), avec le mot qui sert d'exemple. */
const EXEMPLES: Record<string, string> = {
  A: 'ananas',
  O: 'orange',
  L: 'lapin',
  M: 'maison',
  N: 'nez',
  P: 'papillon',
  R: 'robot',
  S: 'serpent',
  T: 'tortue',
  V: 'vélo',
  F: 'fusée',
  B: 'bateau',
  D: 'dauphin',
  J: 'jus',
};

const estVoyelle = (lettre: string): boolean => 'AEIOUY'.includes(lettre);

/**
 * Les mots à ranger dans la boîte d'une lettre : ils commencent par ce son et cette lettre, mais pas
 * par la syllabe de l'exemple, ni par deux consonnes de suite comme « fraise ».
 */
const motsDe = (lettre: string): Mot[] => {
  const exemple = MOTS.find((m) => m.mot === EXEMPLES[lettre])!;
  return MOTS.filter(
    (m) =>
      m !== exemple &&
      m.debut === lettre.toLowerCase() &&
      slug(m.mot)[0].toUpperCase() === lettre &&
      (estVoyelle(lettre) || (debutSimple(m) && !memePremiereSyllabe(m, exemple))),
  );
};

const MOTS_PAR_LETTRE = new Map(
  Object.keys(EXEMPLES)
    .map((lettre) => [lettre, motsDe(lettre)] as const)
    .filter(([, mots]) => mots.length > 0),
);

const nbMots = (lettre: string): number => MOTS_PAR_LETTRE.get(lettre)!.length;

const proches = (a: string, b: string): boolean => sonsProches(a.toLowerCase(), b.toLowerCase());

/** Assez de mots pour tenir la série avec les deux boîtes du premier niveau. */
const RICHES = [...MOTS_PAR_LETTRE.keys()].filter((lettre) => nbMots(lettre) >= 3);

/** Un enregistrement dit seulement le son, « llll ». La voix de l'appareil n'en est pas capable. */
const paroleSon = (lettre: string): Parole => ({
  cle: `son-${lettre.toLowerCase()}`,
  texte: `comme au début du mot ${EXEMPLES[lettre]}`,
});

const lettresPossibles = ({ nbBoites }: NiveauLettreSon): string[] =>
  nbBoites === 2 ? RICHES : [...MOTS_PAR_LETTRE.keys()];

/** La première lettre est imposée, les autres vont avec elle : ni trop proches, ni trop rares. */
const choisirLettres = (premiere: string, niveau: NiveauLettreSon, hasard: Hasard): string[] => {
  const possibles = lettresPossibles(niveau);
  const lettres = [premiere];
  const jumelle = niveau.sonsProches && possibles.find((l) => proches(l, premiere));
  if (jumelle) lettres.push(jumelle);
  for (const lettre of melanger(possibles, hasard)) {
    if (lettres.length === niveau.nbBoites) break;
    if (lettres.includes(lettre) || lettres.some((l) => proches(l, lettre))) continue;
    // La dernière boîte complète la série : elle doit avoir assez de mots
    const derniere = lettres.length === niveau.nbBoites - 1;
    const total = [...lettres, lettre].reduce((somme, l) => somme + nbMots(l), 0);
    if (!derniere || total >= IMAGES_PAR_SERIE) lettres.push(lettre);
  }
  return melanger(lettres, hasard);
};

/** Une image par boîte, puis une deuxième, tant qu'il reste des mots et de la place. */
const choisirImages = (lettres: readonly string[], hasard: Hasard): Map<string, Mot[]> => {
  const sacs = lettres.map((l) => melanger(MOTS_PAR_LETTRE.get(l)!, hasard));
  const choisies = new Map(lettres.map((l): [string, Mot[]] => [l, []]));
  for (let i = 0, reste = IMAGES_PAR_SERIE; reste > 0; i++) {
    const mot = sacs[i % sacs.length].pop();
    if (!mot) continue;
    choisies.get(lettres[i % lettres.length])!.push(mot);
    reste--;
  }
  return choisies;
};

const creerSerie = (
  lettres: readonly string[],
  { avecLettres, aEcouter }: Pick<QuestionLettreSon, 'avecLettres' | 'aEcouter'>,
  hasard: Hasard,
): QuestionLettreSon[] => {
  const choisies = choisirImages(lettres, hasard);
  const ordre = melanger([...choisies.values()].flat(), hasard);
  return ordre.map((image, rang) => {
    const dejaRangees = ordre.slice(0, rang);
    const boites = lettres.map((lettre): Boite => {
      const toutes = choisies.get(lettre)!;
      const images = dejaRangees.filter((mot) => toutes.includes(mot));
      return { lettre, images, remplie: images.length === toutes.length };
    });
    const sienne = choisies.get(lettreDe(image))!;
    const finitLaBoite = sienne.every((mot) => mot === image || dejaRangees.includes(mot));
    return { image, boites, avecLettres, aEcouter: aEcouter && rang === 0, rang, finitLaBoite };
  });
};

const lettreDe = (mot: Mot): string => slug(mot.mot)[0].toUpperCase();

const question = ({ image }: QuestionLettreSon): Parole[] => [
  PHRASES.dansQuelleBoite,
  paroleNom(image),
];

/** Ce qu'une boîte fait entendre quand l'enfant touche son haut-parleur. */
export const direLeSon = ({ lettre }: Boite): Parole[] => [paroleSon(lettre)];

/** Pour réentendre le nom de l'image à ranger. */
export const direLImage = ({ image }: QuestionLettreSon): Parole[] => [paroleNom(image)];

/** La réponse est la boîte où l'enfant range l'image. */
export const LETTRE_SON: Exercice<QuestionLettreSon, Boite, NiveauLettreSon, ModeLettreSon> = {
  id: 'lettre-son',
  titre: 'Lettre et son',
  emoji: '🔤',
  categorie: 'lecture',
  classes: ['GS', 'CP'],
  aide: "Ranger des images dans des boîtes, d'abord à l'oreille : l'enfant écoute chaque boîte jusqu'au bout, puis range, et la lettre apparaît quand la boîte est remplie. Ensuite, les boîtes portent leur lettre. On travaille le son « fff », pas le nom « effe ».",
  nbQuestions: 2 * IMAGES_PAR_SERIE,
  // Avec deux boîtes, on tombe souvent juste par hasard
  reussitesPourMonter: 5,
  paroles: [
    ...Object.values(PHRASES),
    ...[...MOTS_PAR_LETTRE.keys()].map(paroleSon),
    ...[...MOTS_PAR_LETTRE.values()].flat().flatMap((mot) => [paroleMot(mot), paroleNom(mot)]),
  ],
  modes: [
    { nom: "👂 Ranger à l'oreille", avecLettres: false, simple: true },
    { nom: '🔤 Ranger avec les lettres', avecLettres: true },
  ],
  niveaux: [
    { nom: '⭐ Facile (2 boîtes)', nbBoites: 2, sonsProches: false, deuxChoix: true },
    { nom: '⭐⭐ Moyen (3 boîtes)', nbBoites: 3, sonsProches: false },
    { nom: '⭐⭐⭐ Difficile (3 boîtes, sons proches)', nbBoites: 3, sonsProches: true },
  ],

  creerGenerateur({ niveau, mode: { avecLettres } }, hasard) {
    const possibles = lettresPossibles(niveau);
    // Au niveau difficile, on part d'une lettre qui a un son proche
    const premieres = niveau.sonsProches
      ? possibles.filter((lettre) => possibles.some((autre) => proches(lettre, autre)))
      : possibles;
    const piocher = creerPioche(premieres, hasard);
    const dejaEcoutees = new Set<string>();
    let serie: QuestionLettreSon[] = [];
    return () => {
      if (serie.length === 0) {
        const lettres = choisirLettres(piocher(), niveau, hasard);
        const aEcouter = !avecLettres && lettres.some((lettre) => !dejaEcoutees.has(lettre));
        for (const lettre of lettres) dejaEcoutees.add(lettre);
        serie = creerSerie(lettres, { avecLettres, aEcouter }, hasard);
      }
      return serie.shift()!;
    };
  },

  serieEnCours: ({ rang }) => rang < IMAGES_PAR_SERIE - 1,

  preparation: ({ aEcouter }) =>
    aEcouter
      ? { ecrite: 'Écoute le son de chaque boîte !', parlee: [PHRASES.ecouteLesBoites] }
      : null,

  consigne: (q) => ({
    ecrite: 'Dans quelle boîte faut-il ranger cette image ?',
    parlee: question(q),
  }),

  notion: ({ image }) => `la lettre ${lettreDe(image)}`,

  corriger({ image, avecLettres, finitLaBoite }, { lettre }) {
    if (lettre !== lettreDe(image)) {
      return { juste: false, paroles: [PHRASES.pasCetteBoite, paroleSon(lettre), ESSAIE_ENCORE] };
    }
    return {
      juste: true,
      paroles: [
        paroleMot(image),
        PHRASES.commenceParLeSon,
        paroleSon(lettre),
        ...(finitLaBoite && !avecLettres ? [PHRASES.ceSonSecrit] : []),
      ],
    };
  },

  indice: (q, erreurs) => ({
    ecrit: 'Écoute le début du mot, puis chaque boîte',
    etapes: [
      { paroles: [ECOUTE_LENTEMENT, lentement(paroleMot(q.image))] },
      ...q.boites
        .filter((boite) => !erreurs.includes(boite))
        .map((boite) => ({ paroles: direLeSon(boite), cible: boite })),
      { paroles: question(q) },
    ],
  }),

  seuilIndice: ({ boites }) => seuilSelonChoix(boites.length),
};
