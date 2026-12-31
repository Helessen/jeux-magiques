import { Exercice, MODE_UNIQUE, Niveau } from '../moteur/exercice';
import { elementAuHasard, intervalle } from '../moteur/hasard';
import { compter } from '../moteur/indice';
import { COMPTONS, ESSAIE_ENCORE, NON, paroleNombre } from '../moteur/paroles';

const PHRASES = {
  plusConsigne: { cle: 'plus-consigne', texte: 'Où y en a-t-il le plus ?' },
  iciIlYEnA: { cle: 'ici-il-y-en-a', texte: 'Ici, il y en a' },
  cestLePlus: { cle: 'cest-le-plus', texte: "C'est le plus !" },
};

interface NiveauPlus extends Niveau {
  max: number;
  /** Différence minimale entre les deux quantités. */
  ecart: number;
  /** Les objets les plus nombreux sont dessinés plus petits. */
  piege: boolean;
}

export interface QuestionPlus {
  quantites: [number, number];
  plusGrande: number;
  objet: string;
  piege: boolean;
}

const OBJETS = ['🍎', '⭐', '🐟', '🚗', '🎈', '🐞', '🌸', '🍪'];

/** La réponse est la quantité du groupe choisi. */
export const PLUS: Exercice<QuestionPlus, number, NiveauPlus> = {
  id: 'plus',
  titre: 'Qui en a le plus ?',
  emoji: '⚖️',
  categorie: 'maths',
  classes: ['MS', 'GS'],
  aide: 'Comparer deux collections. Au niveau difficile, piège : les objets les plus nombreux sont les plus petits. Il faut compter, pas regarder la place prise.',
  nbQuestions: 10,
  paroles: Object.values(PHRASES),
  modes: [MODE_UNIQUE],
  // Avec deux choix seulement, trois réussites de suite arrivent une fois sur huit par hasard
  reussitesPourMonter: 5,
  niveaux: [
    { nom: '⭐ Facile (grand écart)', max: 6, ecart: 2, piege: false, deuxChoix: true },
    { nom: "⭐⭐ Moyen (jusqu'à 8)", max: 8, ecart: 1, piege: false, deuxChoix: true },
    {
      nom: '⭐⭐⭐ Difficile (tailles différentes)',
      max: 9,
      ecart: 1,
      piege: true,
      deuxChoix: true,
    },
  ],

  creerGenerateur({ niveau: { max, ecart, piege } }, hasard) {
    const nombres = intervalle(1, max);
    const paires = nombres.flatMap((a) =>
      nombres.filter((b) => Math.abs(a - b) >= ecart).map((b): [number, number] => [a, b]),
    );
    return () => {
      const quantites = elementAuHasard(paires, hasard);
      return {
        quantites,
        plusGrande: Math.max(...quantites),
        objet: elementAuHasard(OBJETS, hasard),
        piege,
      };
    };
  },

  consigne: () => ({
    ecrite: 'Où y en a-t-il le plus ?',
    parlee: [PHRASES.plusConsigne],
  }),

  notion: ({ quantites: [a, b] }) => `un écart de ${Math.abs(a - b)}`,

  corriger: ({ plusGrande }, reponse) =>
    reponse === plusGrande
      ? {
          juste: true,
          paroles: [PHRASES.iciIlYEnA, paroleNombre(reponse), PHRASES.cestLePlus],
        }
      : { juste: false, paroles: [NON, PHRASES.iciIlYEnA, paroleNombre(reponse), ESSAIE_ENCORE] },

  indice: ({ quantites }) => ({
    ecrit: 'Comptons chaque groupe',
    etapes: [
      { paroles: [COMPTONS] },
      ...quantites.flatMap((groupe) =>
        compter(1, groupe).map(({ paroles, cible }) => ({
          paroles,
          cible: { groupe, compte: cible },
        })),
      ),
      { paroles: [PHRASES.plusConsigne] },
    ],
  }),

  // Il n'y a que deux groupes : l'aide arrive dès la première erreur
  seuilIndice: () => 1,
};
