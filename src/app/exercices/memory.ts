import { Mot, MOTS } from '../donnees/mots';
import { Exercice, MODE_UNIQUE, Niveau } from '../moteur/exercice';
import { creerPioche, melanger } from '../moteur/hasard';

const PHRASES = {
  trouvePaires: {
    cle: 'trouve-paires',
    texte: 'Retourne deux cartes. Trouve les images pareilles.',
  },
  toutesPaires: { cle: 'toutes-paires', texte: 'Tu as trouvé toutes les paires !' },
  souviensToi: {
    cle: 'souviens-toi',
    texte: 'Tu as déjà vu cette image. Souviens-toi où elle est !',
  },
  jeMontreCartes: {
    cle: 'je-montre-cartes',
    texte: 'Regarde bien, je te montre toutes les cartes.',
  },
};

interface NiveauMemory extends Niveau {
  nbPaires: number;
}

export interface CarteMemory {
  mot: Mot;
}

export interface QuestionMemory {
  /** Toutes les cartes, mélangées : chaque image y est deux fois. */
  paires: CarteMemory[];
}

/** Toutes les paires sont trouvées, ou l'enfant a souvent oublié une carte déjà vue. */
export type ReponseMemory = 'fini' | 'oublis';

/** Ce que l'aide montre : toutes les cartes, le temps de la phrase. */
export const TOUT_MONTRER = 'tout';

export const MEMORY: Exercice<QuestionMemory, ReponseMemory, NiveauMemory> = {
  id: 'memory',
  titre: 'Le memory',
  emoji: '🃏',
  categorie: 'lecture',
  classes: ['MS', 'GS'],
  aide: "Retrouver les paires d'images cachées, de 4 à 12 cartes. Se tromper au hasard est normal : seuls les oublis répétés d'une carte déjà vue comptent comme une erreur.",
  nbQuestions: 3,
  // Une partie est courte : deux grilles réussies de suite suffisent
  reussitesPourMonter: 2,
  paroles: Object.values(PHRASES),
  modes: [MODE_UNIQUE],
  niveaux: [
    { nom: '⭐ 4 cartes', nbPaires: 2 },
    { nom: '⭐⭐ 6 cartes', nbPaires: 3 },
    { nom: '⭐⭐⭐ 8 cartes', nbPaires: 4 },
    { nom: '⭐⭐⭐⭐ 12 cartes', nbPaires: 6 },
  ],

  creerGenerateur({ niveau: { nbPaires } }, hasard) {
    const piocher = creerPioche(MOTS, hasard);
    return () => {
      // Deux mots de la banque peuvent partager la même image
      const mots = new Map<string, Mot>();
      while (mots.size < nbPaires) {
        const mot = piocher();
        mots.set(mot.emoji, mot);
      }
      const choisis = [...mots.values()];
      return {
        paires: melanger(
          [...choisis, ...choisis].map((mot) => ({ mot })),
          hasard,
        ),
      };
    };
  },

  consigne: () => ({
    ecrite: 'Trouve les images pareilles !',
    parlee: [PHRASES.trouvePaires],
  }),

  notion: ({ paires }) => `${paires.length} cartes`,

  corriger: (_, reponse) =>
    reponse === 'fini'
      ? { juste: true, paroles: [PHRASES.toutesPaires] }
      : { juste: false, paroles: [PHRASES.souviensToi] },

  indice: () => ({
    ecrit: 'Regarde bien où sont les images',
    etapes: [{ paroles: [PHRASES.jeMontreCartes], cible: TOUT_MONTRER }],
  }),
};
