import { ALPHABET, paroleLettre } from '../donnees/lettres';
import { Point, TRACES, Trait } from '../donnees/traces';
import { Exercice, MODE_UNIQUE, Niveau } from '../moteur/exercice';
import { creerPioche } from '../moteur/hasard';
import { ESSAIE_ENCORE } from '../moteur/paroles';

const PHRASES = {
  dessineLaLettre: { cle: 'dessine-la-lettre', texte: 'Dessine la lettre' },
  parsDuPointVert: { cle: 'pars-du-point-vert', texte: '. Pars du point vert.' },
  tuAsDessineLe: { cle: 'tu-as-dessine-le', texte: 'Tu as dessiné le' },
  suisLePointBleu: {
    cle: 'suis-le-point-bleu',
    texte: 'Regarde le point bleu, puis fais comme lui.',
  },
  resteSurLeChemin: { cle: 'reste-sur-le-chemin', texte: 'Reste sur le chemin.' },
};

interface NiveauTracer extends Niveau {
  lettres: string[];
  /** Écart permis autour du modèle, dans un carré de 100 sur 100. */
  tolerance: number;
}

export interface QuestionTracer {
  lettre: string;
  traits: Trait[];
  tolerance: number;
}

/** « fini » : tous les traits sont faits. « sorti » : le crayon s'est trop éloigné du modèle. */
export type ReponseTracer = 'fini' | 'sorti';

/** On ne « sort » du modèle qu'un peu après la limite, pour pardonner les petits écarts. */
const MARGE_SORTIE = 1.5;

const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

export interface Avancement {
  /** Nombre de points du modèle déjà parcourus. */
  atteints: number;
  sorti: boolean;
}

/** L'enfant peut commencer s'il est assez près du point de départ. */
export const peutCommencer = (
  trait: Trait,
  atteints: number,
  crayon: Point,
  tolerance: number,
): boolean => distance(trait[Math.max(atteints - 1, 0)], crayon) <= tolerance * MARGE_SORTIE;

/**
 * Fait avancer le tracé d'un trait quand le crayon arrive à un nouvel endroit. Les points du
 * modèle doivent être parcourus dans l'ordre : on suit le geste, pas seulement la forme finale.
 */
export const avancer = (
  trait: Trait,
  atteints: number,
  crayon: Point,
  tolerance: number,
): Avancement => {
  let total = atteints;
  while (total < trait.length && distance(trait[total], crayon) <= tolerance) total++;
  const sorti = trait.every((point) => distance(point, crayon) > tolerance * MARGE_SORTIE);
  return { atteints: total, sorti };
};

export const TRACER: Exercice<QuestionTracer, ReponseTracer, NiveauTracer> = {
  id: 'tracer',
  titre: 'Dessiner les lettres',
  emoji: '✍️',
  categorie: 'lecture',
  classes: ['GS'],
  aide: "Tracer les lettres majuscules dans le bon sens, à la souris ou au doigt. L'enfant part du point vert et suit le chemin. Il peut s'arrêter en route et reprendre.",
  nbQuestions: 6,
  paroles: [...Object.values(PHRASES), ...ALPHABET.map(paroleLettre)],
  modes: [MODE_UNIQUE],
  niveaux: [
    { nom: '⭐ Facile (traits droits)', lettres: [...'AEFHIKLMNTVXYZ'], tolerance: 15 },
    { nom: '⭐⭐ Moyen (toutes les lettres)', lettres: ALPHABET, tolerance: 13 },
    { nom: '⭐⭐⭐ Difficile (plus précis)', lettres: ALPHABET, tolerance: 9 },
  ],

  creerGenerateur({ niveau: { lettres, tolerance } }, hasard) {
    const piocher = creerPioche(lettres, hasard);
    return () => {
      const lettre = piocher();
      return { lettre, traits: TRACES[lettre], tolerance };
    };
  },

  consigne: ({ lettre }) => ({
    ecrite: `Dessine la lettre ${lettre}`,
    parlee: [PHRASES.dessineLaLettre, paroleLettre(lettre), PHRASES.parsDuPointVert],
  }),

  notion: ({ lettre }) => `la lettre ${lettre}`,

  corriger: ({ lettre }, reponse) =>
    reponse === 'fini'
      ? {
          juste: true,
          paroles: [PHRASES.tuAsDessineLe, paroleLettre(lettre)],
        }
      : {
          juste: false,
          paroles: [PHRASES.resteSurLeChemin, ESSAIE_ENCORE],
        },

  indice: () => ({
    ecrit: 'Suis le point bleu',
    etapes: [{ paroles: [PHRASES.suisLePointBleu] }],
  }),
};
