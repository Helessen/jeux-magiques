import { Exercice, MODE_UNIQUE, Niveau, Parole } from '../moteur/exercice';
import { creerPioche, elementAuHasard, intervalle } from '../moteur/hasard';
import { compter } from '../moteur/indice';
import { COMPTONS, paroleNombre } from '../moteur/paroles';
import { slug } from '../moteur/texte';

const PHRASES = {
  donneMoi: { cle: 'donne-moi', texte: 'Donne-moi' },
  tuMasDonne: { cle: 'tu-mas-donne', texte: "Tu m'as donné" },
  tuEnAsMis: { cle: 'tu-en-as-mis', texte: 'Tu en as mis' },
  jenVeux: { cle: 'jen-veux', texte: "J'en veux" },
};

interface NiveauMarchand extends Niveau {
  min: number;
  max: number;
}

interface Article {
  emoji: string;
  pluriel: string;
}

export interface QuestionMarchand {
  article: Article;
  demande: number;
  /** Nombre d'articles sur l'étalage : toujours plus que demandé. */
  stock: number;
}

const ARTICLES: Article[] = [
  { emoji: '🍎', pluriel: 'pommes' },
  { emoji: '🍌', pluriel: 'bananes' },
  { emoji: '🍓', pluriel: 'fraises' },
  { emoji: '🥕', pluriel: 'carottes' },
  { emoji: '🍬', pluriel: 'bonbons' },
  { emoji: '🍪', pluriel: 'gâteaux' },
  { emoji: '🍋', pluriel: 'citrons' },
];

const paroleArticle = ({ pluriel }: Article): Parole => ({
  cle: `pluriel-${slug(pluriel)}`,
  texte: pluriel,
});

/** La réponse est le nombre d'articles mis dans le panier. */
export const MARCHAND: Exercice<QuestionMarchand, number, NiveauMarchand> = {
  id: 'marchand',
  titre: 'Le marchand',
  emoji: '🛒',
  categorie: 'maths',
  classes: ['GS'],
  aide: "Mettre exactement le bon nombre d'objets dans le panier. On vérifie que l'enfant sait s'arrêter au bon nombre, pas seulement réciter la comptine.",
  nbQuestions: 10,
  paroles: [...Object.values(PHRASES), ...ARTICLES.map(paroleArticle)],
  modes: [MODE_UNIQUE],
  niveaux: [
    { nom: '⭐ Facile (2 à 5)', min: 2, max: 5 },
    { nom: '⭐⭐ Moyen (3 à 7)', min: 3, max: 7 },
    { nom: '⭐⭐⭐ Difficile (5 à 10)', min: 5, max: 10 },
  ],

  creerGenerateur({ niveau: { min, max } }, hasard) {
    const piocher = creerPioche(intervalle(min, max), hasard);
    return () => ({
      article: elementAuHasard(ARTICLES, hasard),
      demande: piocher(),
      stock: max + 2,
    });
  },

  consigne: ({ article, demande }) => ({
    ecrite: `Donne-moi ${demande} ${article.emoji}`,
    parlee: [PHRASES.donneMoi, paroleNombre(demande), paroleArticle(article)],
  }),

  notion: ({ demande }) => `donner ${demande} objets`,

  corriger: ({ article, demande }, donnes) =>
    donnes === demande
      ? {
          juste: true,
          paroles: [PHRASES.tuMasDonne, paroleNombre(demande), paroleArticle(article)],
        }
      : {
          juste: false,
          paroles: [
            PHRASES.tuEnAsMis,
            paroleNombre(donnes),
            PHRASES.jenVeux,
            paroleNombre(demande),
          ],
        },

  indice: ({ demande }, erreurs) => ({
    ecrit: `Comptons le panier. Il en faut ${demande}`,
    etapes: [
      { paroles: [COMPTONS] },
      ...compter(1, erreurs.at(-1)!),
      { paroles: [PHRASES.jenVeux, paroleNombre(demande)] },
    ],
  }),
};
