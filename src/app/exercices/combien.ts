import { Exercice, MODE_UNIQUE, Niveau } from '../moteur/exercice';
import { creerPioche, entierAuHasard, intervalle, nombresProches } from '../moteur/hasard';
import { compter } from '../moteur/indice';
import { CA_FAIT, CE_NEST_PAS, COMPTONS, ET, paroleNombre } from '../moteur/paroles';

const PHRASES = {
  combienConsigne: {
    cle: 'combien-consigne',
    texte: 'Regarde bien ! Combien y a-t-il de points ?',
  },
  compteBien: { cle: 'compte-bien', texte: 'Compte bien les points !' },
  ilYEnA: { cle: 'il-y-en-a', texte: 'Il y en a' },
};

interface NiveauCombien extends Niveau {
  min: number;
  max: number;
  deuxDes: boolean;
}

export interface QuestionCombien {
  total: number;
  /** Les points de chaque dé : [4], ou [5, 2] pour faire 7. */
  des: number[];
  choix: number[];
}

export const COMBIEN: Exercice<QuestionCombien, number, NiveauCombien> = {
  id: 'combien',
  titre: "Combien j'en vois ?",
  emoji: '🎲',
  categorie: 'maths',
  classes: ['MS', 'GS'],
  aide: "Reconnaître la quantité de points sur un dé, d'abord en comptant, puis d'un coup d'œil. Au niveau difficile, il y a deux dés (7 = 5 et 2).",
  nbQuestions: 10,
  paroles: Object.values(PHRASES),
  modes: [MODE_UNIQUE],
  niveaux: [
    { nom: '⭐ Facile (1 à 4)', min: 1, max: 4, deuxDes: false },
    { nom: '⭐⭐ Moyen (1 à 6)', min: 1, max: 6, deuxDes: false },
    { nom: '⭐⭐⭐ Difficile (4 à 10, deux dés)', min: 4, max: 10, deuxDes: true },
  ],

  creerGenerateur({ niveau: { min, max, deuxDes } }, hasard) {
    const piocher = creerPioche(intervalle(min, max), hasard);
    return () => {
      const total = piocher();
      // Avec deux dés, chacun montre entre 1 et 6 points
      const premier = deuxDes
        ? entierAuHasard(Math.max(1, total - 6), Math.min(6, total - 1), hasard)
        : total;
      return {
        total,
        des: deuxDes ? [premier, total - premier] : [premier],
        choix: nombresProches(total, 4, Math.max(1, min - 1), Math.min(10, max + 1), hasard),
      };
    };
  },

  consigne: () => ({
    ecrite: 'Regarde bien ! Combien de points ?',
    parlee: [PHRASES.combienConsigne],
  }),

  notion: ({ total }) => (total === 1 ? '1 point' : `${total} points`),

  corriger({ total, des }, reponse) {
    if (reponse !== total) {
      return {
        juste: false,
        paroles: [CE_NEST_PAS, paroleNombre(reponse), PHRASES.compteBien],
      };
    }
    return {
      juste: true,
      paroles:
        des.length === 2
          ? [paroleNombre(des[0]), ET, paroleNombre(des[1]), CA_FAIT, paroleNombre(total)]
          : [PHRASES.ilYEnA, paroleNombre(total)],
    };
  },

  indice: ({ total }) => ({
    ecrit: 'Comptons ensemble',
    etapes: [{ paroles: [COMPTONS] }, ...compter(1, total)],
  }),
};
