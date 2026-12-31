import { Exercice, MODE_UNIQUE, Niveau, Parole } from '../moteur/exercice';
import { elementAuHasard, entierAuHasard, intervalle, melanger } from '../moteur/hasard';
import { seuilSelonChoix } from '../moteur/indice';

const PHRASES = {
  collierConsigne: { cle: 'collier-consigne', texte: 'Quelle perle vient après ?' },
  cestLaPerle: { cle: 'cest-la-perle', texte: "C'est la perle" },
  regardeCollier: { cle: 'regarde-collier', texte: 'Non, regarde bien le collier !' },
};

interface NiveauCollier extends Niveau {
  /** Une lettre par couleur : « AAB » donne rouge, rouge, bleu, rouge, rouge, bleu… */
  motifs: string[];
}

export interface Perle {
  nom: string;
  couleur: string;
}

export interface QuestionCollier {
  motif: string;
  perles: Perle[];
  suivante: Perle;
  choix: Perle[];
}

const PALETTE: Perle[] = [
  { nom: 'rouge', couleur: '#ff6b6b' },
  { nom: 'bleu', couleur: '#4dabf7' },
  { nom: 'vert', couleur: '#51cf66' },
  { nom: 'jaune', couleur: '#fcc419' },
  { nom: 'violet', couleur: '#b197fc' },
  { nom: 'orange', couleur: '#ffa94d' },
];

const paroleCouleur = ({ nom }: Perle): Parole => ({ cle: `couleur-${nom}`, texte: nom });

export const COLLIER: Exercice<QuestionCollier, Perle, NiveauCollier> = {
  id: 'collier',
  titre: 'Le collier de perles',
  emoji: '📿',
  categorie: 'maths',
  classes: ['MS', 'GS', 'CP'],
  aide: "Trouver la perle suivante d'un motif qui se répète (rouge, bleu, rouge, bleu…). Les motifs se compliquent avec le niveau.",
  nbQuestions: 10,
  paroles: [...Object.values(PHRASES), ...PALETTE.map(paroleCouleur)],
  modes: [MODE_UNIQUE],
  niveaux: [
    { nom: '⭐ Facile (AB AB AB)', motifs: ['AB'] },
    { nom: '⭐⭐ Moyen (AAB, ABB, ABC)', motifs: ['AAB', 'ABB', 'ABC'] },
    { nom: '⭐⭐⭐ Difficile (AABB, AABC…)', motifs: ['AABB', 'AABC', 'ABCC', 'ABAC'] },
  ],

  creerGenerateur:
    ({ niveau: { motifs } }, hasard) =>
    () => {
      const motif = elementAuHasard(motifs, hasard);
      const lettres = [...new Set(motif)];
      const couleurs = melanger(PALETTE, hasard);
      const perle = (position: number) => couleurs[lettres.indexOf(motif[position % motif.length])];
      // Au moins deux tours complets, pour que le motif se voie
      const longueur = motif.length * 2 + entierAuHasard(0, motif.length - 1, hasard);
      return {
        motif,
        perles: intervalle(0, longueur - 1).map(perle),
        suivante: perle(longueur),
        // Les couleurs du motif, et une de plus
        choix: melanger(couleurs.slice(0, lettres.length + 1), hasard),
      };
    },

  consigne: () => ({
    ecrite: 'Quelle perle vient après ?',
    parlee: [PHRASES.collierConsigne],
  }),

  notion: ({ motif }) => `le motif ${motif}`,

  corriger: ({ suivante }, perle) =>
    perle === suivante
      ? {
          juste: true,
          paroles: [PHRASES.cestLaPerle, paroleCouleur(perle)],
        }
      : {
          juste: false,
          paroles: [PHRASES.regardeCollier],
        },

  indice: ({ perles }) => ({
    ecrit: 'Récite les couleurs du collier',
    etapes: [
      ...perles.map((perle, position) => ({ paroles: [paroleCouleur(perle)], cible: position })),
      { paroles: [PHRASES.collierConsigne], cible: perles.length },
    ],
  }),

  seuilIndice: ({ choix }) => seuilSelonChoix(choix.length),
};
