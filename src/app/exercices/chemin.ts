import { Exercice, MODE_UNIQUE, Niveau } from '../moteur/exercice';
import { entierAuHasard, intervalle, nombresProches } from '../moteur/hasard';
import { compter } from '../moteur/indice';
import { CE_NEST_PAS, COMPTONS, paroleNombre } from '../moteur/paroles';

const PHRASES = {
  cheminConsigne: {
    cle: 'chemin-consigne',
    texte: 'Quel nombre manque sur le chemin de la grenouille ?',
  },
  cheminConsigneChiffre: {
    cle: 'chemin-consigne-chiffre',
    texte: 'Quel chiffre manque sur le chemin de la grenouille ?',
  },
  justeAvant: { cle: 'juste-avant', texte: 'Quel nombre vient juste avant' },
  justeAvantChiffre: { cle: 'juste-avant-chiffre', texte: 'Quel chiffre vient juste avant' },
  etApres: { cle: 'et-apres', texte: 'Et après ?' },
  compteDepuisLeDebut: { cle: 'compte-depuis-le-debut', texte: 'Compte depuis le début !' },
};

interface NiveauChemin extends Niveau {
  max: number;
  longueur: number;
  /** Au niveau facile, on ne cache jamais le premier nombre : « avant 1 » est plus dur. */
  premierVisible: boolean;
}

export interface QuestionChemin {
  suite: number[];
  manquant: number;
  choix: number[];
}

/**
 * Un chiffre est un signe, de 0 à 9 : « 12 » est un nombre qui s'écrit avec deux chiffres. On dit
 * « nombre » dès qu'un seul de ceux que l'enfant voit en a deux, sinon le mot donnerait la réponse.
 */
const queDesChiffres = ({ suite, choix }: QuestionChemin): boolean =>
  [...suite, ...choix].every((n) => n < 10);

export const CHEMIN: Exercice<QuestionChemin, number, NiveauChemin> = {
  id: 'chemin',
  titre: 'Le chemin des nombres',
  emoji: '🐸',
  categorie: 'maths',
  classes: ['GS', 'CP'],
  aide: "Trouver le nombre qui manque dans une suite : chaque nombre, c'est le précédent plus un.",
  nbQuestions: 10,
  paroles: Object.values(PHRASES),
  modes: [MODE_UNIQUE],
  niveaux: [
    { nom: '⭐ Facile (de 1 à 5)', max: 5, longueur: 5, premierVisible: true },
    { nom: "⭐⭐ Moyen (jusqu'à 10)", max: 10, longueur: 6, premierVisible: false },
    {
      nom: "⭐⭐⭐ Difficile (jusqu'à 20)",
      max: 20,
      longueur: 6,
      premierVisible: false,
      classes: ['CP'], // les dizaines ne sont pas au programme de la grande section
    },
  ],

  creerGenerateur:
    ({ niveau: { max, longueur, premierVisible } }, hasard) =>
    () => {
      const depart = entierAuHasard(1, max - longueur + 1, hasard);
      const suite = intervalle(depart, depart + longueur - 1);
      const manquant = suite[entierAuHasard(premierVisible ? 1 : 0, longueur - 1, hasard)];
      return { suite, manquant, choix: nombresProches(manquant, 4, 1, max, hasard) };
    },

  consigne: (question) =>
    queDesChiffres(question)
      ? { ecrite: 'Quel chiffre manque ?', parlee: [PHRASES.cheminConsigneChiffre] }
      : { ecrite: 'Quel nombre manque ?', parlee: [PHRASES.cheminConsigne] },

  notion: ({ manquant }) => `le ${manquant < 10 ? 'chiffre' : 'nombre'} ${manquant}`,

  corriger: ({ suite, manquant }, reponse) =>
    reponse === manquant
      ? { juste: true, paroles: suite.map(paroleNombre) }
      : {
          juste: false,
          paroles: [CE_NEST_PAS, paroleNombre(reponse), PHRASES.compteDepuisLeDebut],
        },

  indice(question) {
    const { suite, manquant } = question;
    const [premier, deuxieme] = suite;
    if (manquant === premier) {
      const chiffre = queDesChiffres(question);
      const justeAvant = chiffre ? PHRASES.justeAvantChiffre : PHRASES.justeAvant;
      return {
        ecrit: `Quel ${chiffre ? 'chiffre' : 'nombre'} vient juste avant ${deuxieme} ?`,
        etapes: [{ paroles: [justeAvant, paroleNombre(deuxieme)], cible: deuxieme }],
      };
    }
    return {
      ecrit: 'Comptons, puis trouve la suite',
      etapes: [
        { paroles: [COMPTONS] },
        ...compter(premier, manquant - 1),
        { paroles: [PHRASES.etApres], cible: manquant },
      ],
    };
  },
};
