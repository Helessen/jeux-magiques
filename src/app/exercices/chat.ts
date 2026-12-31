import { Exercice, MODE_UNIQUE, Niveau, Parole } from '../moteur/exercice';
import { creerPioche, melanger } from '../moteur/hasard';
import { direLesCartes, seuilSelonChoix } from '../moteur/indice';
import { ESSAIE_ENCORE } from '../moteur/paroles';

export type Position = 'sur' | 'sous' | 'dans' | 'devant' | 'derriere' | 'a-cote';

/** Des plus faciles aux plus difficiles : les niveaux prennent les premières. */
const POSITIONS: readonly { position: Position; texte: string }[] = [
  { position: 'sur', texte: 'sur la boîte' },
  { position: 'sous', texte: 'sous la boîte' },
  { position: 'dans', texte: 'dans la boîte' },
  { position: 'devant', texte: 'devant la boîte' },
  { position: 'derriere', texte: 'derrière la boîte' },
  { position: 'a-cote', texte: 'à côté de la boîte' },
];

const PHRASES = {
  montreChat: { cle: 'montre-chat', texte: 'Montre-moi le chat' },
  leChatEst: { cle: 'le-chat-est', texte: 'Le chat est' },
  nonIciChat: { cle: 'non-ici-chat', texte: 'Non, ici le chat est' },
};

interface NiveauChat extends Niveau {
  /** Le nombre de positions utilisées. */
  connues: number;
  nbCartes: number;
}

export interface CarteChat {
  position: Position;
  texte: string;
}

export interface QuestionChat {
  cartes: CarteChat[];
  bonne: CarteChat;
}

const parolePosition = ({ position, texte }: CarteChat): Parole => ({
  cle: `position-${position}`,
  texte,
});

export const OU_EST_LE_CHAT: Exercice<QuestionChat, CarteChat, NiveauChat> = {
  id: 'chat',
  titre: 'Où est le chat ?',
  emoji: '📦',
  categorie: 'maths',
  classes: ['MS'],
  aide: "Se repérer dans l'espace : comprendre « sur », « sous », « dans », « devant », « derrière » et « à côté ». Faire dire à l'enfant où est le chat avant de toucher l'image.",
  nbQuestions: 8,
  paroles: [...Object.values(PHRASES), ...POSITIONS.map(parolePosition)],
  modes: [MODE_UNIQUE],
  niveaux: [
    { nom: '⭐ Facile (sur, sous, dans)', connues: 3, nbCartes: 3 },
    { nom: '⭐⭐ Moyen (devant, derrière)', connues: 5, nbCartes: 4 },
    { nom: '⭐⭐⭐ Difficile (6 images)', connues: 6, nbCartes: 6 },
  ],

  creerGenerateur({ niveau: { connues, nbCartes } }, hasard) {
    const positions = POSITIONS.slice(0, connues);
    const piocher = creerPioche(positions, hasard);
    return () => {
      const bonne = piocher();
      const autres = melanger(
        positions.filter((p) => p !== bonne),
        hasard,
      ).slice(0, nbCartes - 1);
      return { cartes: melanger([bonne, ...autres], hasard), bonne };
    };
  },

  consigne: ({ bonne }) => ({
    ecrite: 'Montre-moi le chat… (écoute bien 🔊)',
    parlee: [PHRASES.montreChat, parolePosition(bonne)],
  }),

  notion: ({ bonne }) => bonne.texte,

  corriger: ({ bonne }, choisie) =>
    choisie === bonne
      ? { juste: true, paroles: [PHRASES.leChatEst, parolePosition(bonne)] }
      : {
          juste: false,
          paroles: [PHRASES.nonIciChat, parolePosition(choisie), ESSAIE_ENCORE],
        },

  indice: ({ cartes, bonne }, erreurs) => ({
    ecrit: 'Écoute où est le chat sur chaque image',
    etapes: direLesCartes(cartes, erreurs, parolePosition, [
      PHRASES.montreChat,
      parolePosition(bonne),
    ]),
  }),

  seuilIndice: ({ cartes }) => seuilSelonChoix(cartes.length),
};
