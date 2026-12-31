import { Detail, DETAILS, Monstre } from '../donnees/monstres';
import { MOTS } from '../donnees/mots';
import { Exercice, Mode, Niveau, Parole } from '../moteur/exercice';
import { creerPioche, elementAuHasard, Hasard, intervalle, melanger } from '../moteur/hasard';
import { seuilSelonChoix } from '../moteur/indice';

const PHRASES = {
  trouvePareil: { cle: 'trouve-pareil', texte: "Trouve l'image pareille." },
  trouvePasPareil: {
    cle: 'trouve-pas-pareil',
    texte: "Une image n'est pas pareille que les autres. Laquelle ?",
  },
  ouiPareil: { cle: 'oui-pareil', texte: "Oui, c'est pareil !" },
  ouiPasPareil: { cle: 'oui-pas-pareil', texte: "Oui, elle n'est pas pareille !" },
  nonPasPareil: { cle: 'non-pas-pareil', texte: "Non, ce n'est pas pareil. Regarde bien !" },
  nonPareille: { cle: 'non-pareille', texte: "Non, celle-là est comme d'autres. Regarde bien !" },
  regardeImages: { cle: 'regarde-images', texte: 'Regarde bien chaque image.' },
};

/** Où regarder quand deux monstres se ressemblent. */
const REGARDE: Record<Detail, Parole> = {
  couleur: { cle: 'regarde-couleur', texte: 'Regarde bien la couleur.' },
  yeux: { cle: 'regarde-yeux', texte: 'Regarde bien les yeux.' },
  bouche: { cle: 'regarde-bouche', texte: 'Regarde bien la bouche.' },
  tete: { cle: 'regarde-tete', texte: 'Regarde bien ce qui est sur la tête.' },
};

type TypeImages = 'variees' | 'famille' | 'monstres';

interface NiveauPareil extends Niveau {
  nbCartes: number;
  images: TypeImages;
}

interface ModePareil extends Mode {
  type: 'pareil' | 'intrus';
}

/** Une image de la banque, ou un monstre. */
export type Image = string | Monstre;

export interface CarteImage {
  image: Image;
}

export interface QuestionPareil {
  images: TypeImages;
  /** L'image à retrouver, ou rien s'il faut trouver celle qui n'est pas pareille. */
  modele: Image | null;
  cartes: CarteImage[];
  bonne: CarteImage;
}

const NOTIONS: Record<TypeImages, string> = {
  variees: 'des images très différentes',
  famille: 'des images de la même famille',
  monstres: 'des petits détails',
};

const THEMES = ['animaux', 'nourriture', 'transports', 'vetements'];

const monstreAuHasard = (hasard: Hasard): Monstre => ({
  couleur: elementAuHasard(DETAILS.couleur, hasard),
  yeux: elementAuHasard(DETAILS.yeux, hasard),
  bouche: elementAuHasard(DETAILS.bouche, hasard),
  tete: elementAuHasard(DETAILS.tete, hasard),
});

/** Le même monstre, avec un seul détail changé. */
const changer = (monstre: Monstre, detail: Detail, hasard: Hasard): Monstre => ({
  ...monstre,
  [detail]: elementAuHasard(
    (DETAILS[detail] as readonly unknown[]).filter((valeur) => valeur !== monstre[detail]),
    hasard,
  ),
});

/** Renvoie la fonction qui tire une image et d'autres qui ne sont pas pareilles. */
const creerTirage = (
  images: TypeImages,
  nbAutres: number,
  hasard: Hasard,
): (() => { image: Image; autres: Image[] }) => {
  if (images === 'monstres') {
    return () => {
      const image = monstreAuHasard(hasard);
      const details = melanger(Object.keys(DETAILS) as Detail[], hasard).slice(0, nbAutres);
      return { image, autres: details.map((detail) => changer(image, detail, hasard)) };
    };
  }
  const emojis = (theme: string) => [
    ...new Set(MOTS.filter((m) => m.theme === theme).map((m) => m.emoji)),
  ];
  if (images === 'famille') {
    const piocher = creerPioche(THEMES, hasard);
    return () => {
      const [image, ...autres] = melanger(emojis(piocher()), hasard);
      return { image, autres: autres.slice(0, nbAutres) };
    };
  }
  return () => {
    // Une image de chaque famille
    const [image, ...autres] = melanger(THEMES, hasard).map((theme) =>
      elementAuHasard(emojis(theme), hasard),
    );
    return { image, autres: autres.slice(0, nbAutres) };
  };
};

/** Le détail qui distingue deux monstres, s'il s'agit de monstres. */
const detailDifferent = (a: Image, b: Image): Detail | undefined =>
  typeof a === 'string' || typeof b === 'string'
    ? undefined
    : (Object.keys(DETAILS) as Detail[]).find((detail) => a[detail] !== b[detail]);

export const PAREIL: Exercice<QuestionPareil, CarteImage, NiveauPareil, ModePareil> = {
  id: 'pareil',
  titre: 'Pareil, pas pareil',
  emoji: '👯',
  categorie: 'lecture',
  classes: ['PS', 'MS'],
  aide: "Regarder avec attention : retrouver l'image identique au modèle, ou celle qui est différente des autres. Le même regard servira pour distinguer les lettres.",
  nbQuestions: 8,
  paroles: [...Object.values(PHRASES), ...Object.values(REGARDE)],
  modes: [
    { nom: "👯 Trouve l'image pareille", type: 'pareil', simple: true },
    { nom: "🕵️ Trouve celle qui n'est pas pareille", type: 'intrus' },
  ],
  niveaux: [
    { nom: '⭐ Facile (3 images)', nbCartes: 3, images: 'variees' },
    { nom: '⭐⭐ Moyen (4 images de la même famille)', nbCartes: 4, images: 'famille' },
    { nom: '⭐⭐⭐ Difficile (les petits monstres)', nbCartes: 5, images: 'monstres' },
  ],

  creerGenerateur({ niveau: { nbCartes, images }, mode: { type } }, hasard) {
    const tirer = creerTirage(images, type === 'pareil' ? nbCartes - 1 : 1, hasard);
    return () => {
      const { image, autres } = tirer();
      if (type === 'pareil') {
        const bonne = { image };
        const cartes = melanger([bonne, ...autres.map((autre) => ({ image: autre }))], hasard);
        return { images, modele: image, cartes, bonne };
      }
      const bonne = { image: autres[0] };
      const pareilles = intervalle(2, nbCartes).map(() => ({ image }));
      return { images, modele: null, cartes: melanger([bonne, ...pareilles], hasard), bonne };
    };
  },

  consigne: ({ modele }) =>
    modele
      ? { ecrite: "Trouve l'image pareille !", parlee: [PHRASES.trouvePareil] }
      : { ecrite: "Trouve celle qui n'est pas pareille !", parlee: [PHRASES.trouvePasPareil] },

  notion: ({ images }) => NOTIONS[images],

  corriger({ modele, bonne }, choisie) {
    if (choisie === bonne) {
      return { juste: true, paroles: [modele ? PHRASES.ouiPareil : PHRASES.ouiPasPareil] };
    }
    return { juste: false, paroles: [modele ? PHRASES.nonPasPareil : PHRASES.nonPareille] };
  },

  indice({ bonne }, erreurs) {
    const detail = detailDifferent(bonne.image, erreurs.at(-1)!.image);
    const conseil = detail ? REGARDE[detail] : PHRASES.regardeImages;
    return { ecrit: conseil.texte, etapes: [{ paroles: [conseil] }] };
  },

  seuilIndice: ({ cartes }) => seuilSelonChoix(cartes.length),
};
