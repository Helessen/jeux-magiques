import { Mot, MOTS, paroleMot } from '../donnees/mots';
import { Exercice, MODE_UNIQUE, Niveau } from '../moteur/exercice';
import { creerPioche } from '../moteur/hasard';
import { lentement } from '../moteur/indice';
import { ECOUTE_LENTEMENT, paroleNombre } from '../moteur/paroles';

const PHRASES = {
  sylConsigne: { cle: 'syl-consigne', texte: 'Tape sur le tambour pour chaque syllabe :' },
  sylReessaie: { cle: 'syl-reessaie', texte: 'Pas tout à fait. Écoute bien :' },
  ilYA: { cle: 'il-y-a', texte: 'Il y a' },
  uneSyllabe: { cle: 'une-syllabe', texte: 'une syllabe.' },
  syllabes: { cle: 'syllabes', texte: 'syllabes.' },
};

interface NiveauSyllabes extends Niveau {
  max: number;
}

export interface QuestionSyllabes {
  mot: Mot;
  syllabes: number;
}

/** La réponse est le nombre de coups frappés sur le tambour. */
export const SYLLABES: Exercice<QuestionSyllabes, number, NiveauSyllabes> = {
  id: 'syllabes',
  titre: 'Le tambour des syllabes',
  emoji: '🥁',
  categorie: 'lecture',
  classes: ['MS', 'GS'],
  aide: "Découper un mot en syllabes à l'oral (conscience phonologique). L'enfant tape une fois par syllabe, puis valide.",
  nbQuestions: 10,
  paroles: [...Object.values(PHRASES), ...MOTS.filter((m) => m.syllabes !== null).map(paroleMot)],
  modes: [MODE_UNIQUE],
  niveaux: [
    { nom: '⭐ Facile (1 ou 2 syllabes)', max: 2 },
    { nom: "⭐⭐ Moyen (jusqu'à 3)", max: 3 },
    { nom: "⭐⭐⭐ Difficile (jusqu'à 4)", max: 4 },
  ],

  creerGenerateur({ niveau: { max } }, hasard) {
    const questions = MOTS.flatMap((mot) =>
      mot.syllabes !== null && mot.syllabes <= max ? [{ mot, syllabes: mot.syllabes }] : [],
    );
    return creerPioche(questions, hasard);
  },

  consigne: ({ mot }) => ({
    ecrite: 'Tape une fois par syllabe !',
    parlee: [PHRASES.sylConsigne, paroleMot(mot)],
  }),

  notion: ({ syllabes }) =>
    syllabes === 1 ? 'les mots de 1 syllabe' : `les mots de ${syllabes} syllabes`,

  corriger({ mot, syllabes }, coups) {
    if (coups !== syllabes) {
      return {
        juste: false,
        paroles: [PHRASES.sylReessaie, paroleMot(mot)],
      };
    }
    return {
      juste: true,
      paroles: [
        PHRASES.ilYA,
        ...(syllabes === 1 ? [PHRASES.uneSyllabe] : [paroleNombre(syllabes), PHRASES.syllabes]),
      ],
    };
  },

  indice: ({ mot }) => ({
    ecrit: 'Écoute, puis remplis les ronds',
    etapes: [{ paroles: [ECOUTE_LENTEMENT, lentement(paroleMot(mot))] }],
  }),
};
