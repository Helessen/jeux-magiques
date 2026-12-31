import { Exercice, Mode, Niveau } from '../moteur/exercice';
import { creerPioche, elementAuHasard, intervalle, nombresProches } from '../moteur/hasard';
import { compter } from '../moteur/indice';
import { CA_FAIT, CE_NEST_PAS, COMPTONS, ESSAIE_ENCORE, paroleNombre } from '../moteur/paroles';

const PHRASES = {
  combienFont: { cle: 'combien-font', texte: 'Combien font' },
  plus: { cle: 'signe-plus', texte: 'plus' },
  moins: { cle: 'signe-moins', texte: 'moins' },
  combienPourFaire: { cle: 'combien-pour-faire', texte: 'plus combien, pour faire' },
  compteLesObjets: { cle: 'compte-les-objets', texte: 'Compte les objets !' },
};

/** « 5 + 3 = 8 » ou « 8 − 3 = 5 ». */
interface Calcul {
  a: number;
  b: number;
  signe: '+' | '−';
  resultat: number;
}

interface NiveauCalcul extends Niveau {
  calculs: readonly Calcul[];
  /** La plus grande réponse proposée. */
  max: number;
}

type TypeCalcul = 'objets' | 'nombres' | 'trou';

interface ModeCalcul extends Mode {
  type: TypeCalcul;
}

export interface QuestionCalcul extends Calcul {
  type: TypeCalcul;
  objet: string;
  /** Le nombre à trouver : le résultat, ou le deuxième nombre dans un calcul à trou. */
  cherche: number;
  choix: number[];
}

const OBJETS = ['🍎', '⭐', '🐟', '🚗', '🎈', '🐞', '🌸', '🍪'];

/** Les tables d'addition, limitées aux sommes entre min et max. */
const additions = (min: number, max: number): Calcul[] =>
  intervalle(1, 10).flatMap((a) =>
    intervalle(1, 10)
      .map((b): Calcul => ({ a, b, signe: '+', resultat: a + b }))
      .filter(({ resultat }) => resultat >= min && resultat <= max),
  );

/** Chaque addition donne une soustraction : 5 + 3 = 8, donc 8 − 3 = 5. */
const soustractions = (min: number, max: number): Calcul[] =>
  additions(min, max).map(({ a, b, resultat }) => ({
    a: resultat,
    b,
    signe: '−',
    resultat: a,
  }));

export const CALCULS: Exercice<QuestionCalcul, number, NiveauCalcul, ModeCalcul> = {
  id: 'calculs',
  titre: 'Additions et soustractions',
  emoji: '➕',
  categorie: 'maths',
  classes: ['CP'],
  aide: "Ajouter et enlever, d'abord avec des objets. Compter sur ses doigts est normal au début.",
  nbQuestions: 10,
  paroles: Object.values(PHRASES),
  modes: [
    { nom: '🍎 Avec des objets', type: 'objets', simple: true },
    { nom: '🔢 Sans objets', type: 'nombres' },
    { nom: '❓ Additions à trou', type: 'trou' },
  ],
  niveaux: [
    { nom: "⭐ Facile (+ jusqu'à 10)", calculs: additions(2, 10), max: 10 },
    {
      nom: "⭐⭐ Moyen (+ et − jusqu'à 10)",
      calculs: [...additions(5, 10), ...soustractions(3, 10)],
      max: 10,
    },
    {
      nom: "⭐⭐⭐ Difficile (jusqu'à 20)",
      calculs: [...additions(11, 20), ...soustractions(11, 20)],
      max: 20,
    },
  ],

  creerGenerateur({ niveau: { calculs, max }, mode: { type } }, hasard) {
    // « 9 − ? = 4 » n'est pas attendu au CP : les calculs à trou sont des additions
    const piocher = creerPioche(
      type === 'trou' ? calculs.filter((c) => c.signe === '+') : calculs,
      hasard,
    );
    return () => {
      const calcul = piocher();
      const cherche = type === 'trou' ? calcul.b : calcul.resultat;
      return {
        ...calcul,
        type,
        objet: elementAuHasard(OBJETS, hasard),
        cherche,
        choix: nombresProches(cherche, 4, 0, max, hasard),
      };
    };
  },

  consigne: ({ a, b, signe, resultat, type }) =>
    type === 'trou'
      ? {
          ecrite: 'Combien faut-il ajouter ?',
          parlee: [paroleNombre(a), PHRASES.combienPourFaire, paroleNombre(resultat)],
        }
      : {
          ecrite: 'Combien ça fait ?',
          parlee: [
            PHRASES.combienFont,
            paroleNombre(a),
            signe === '+' ? PHRASES.plus : PHRASES.moins,
            paroleNombre(b),
          ],
        },

  notion: ({ a, b, signe }) => `${a} ${signe} ${b}`,

  corriger: ({ a, b, signe, resultat, cherche, type }, reponse) =>
    reponse === cherche
      ? {
          juste: true,
          paroles: [
            paroleNombre(a),
            signe === '+' ? PHRASES.plus : PHRASES.moins,
            paroleNombre(b),
            CA_FAIT,
            paroleNombre(resultat),
          ],
        }
      : {
          juste: false,
          paroles: [
            CE_NEST_PAS,
            paroleNombre(reponse),
            type === 'objets' ? PHRASES.compteLesObjets : ESSAIE_ENCORE,
          ],
        },

  indice({ a, signe, resultat, type }) {
    // Pour ajouter, on part du premier nombre au lieu de tout recompter depuis un
    if (signe === '+') {
      return {
        ecrit:
          type === 'trou' ? `De ${a} à ${resultat}, combien de pas ?` : `Compte à partir de ${a}`,
        etapes: [{ paroles: [COMPTONS] }, ...compter(a, resultat)],
      };
    }
    return {
      ecrit: 'Compte ceux qui restent',
      etapes: [{ paroles: [COMPTONS] }, ...compter(1, resultat)],
    };
  },
};
