import { ALPHABET, paroleLettre } from '../donnees/lettres';
import { Carte, QuestionCartes } from '../moteur/cartes';
import { Exercice, Mode, Niveau } from '../moteur/exercice';
import { creerPioche, melanger } from '../moteur/hasard';
import { seuilSelonChoix } from '../moteur/indice';
import { ESSAIE_ENCORE, NON_CEST_LE } from '../moteur/paroles';

const PHRASES = {
  trouveLaLettre: { cle: 'trouve-la-lettre', texte: 'Trouve la lettre' },
  trouveLaMemeLettre: { cle: 'trouve-la-meme-lettre', texte: 'Trouve la même lettre :' },
  trouveLePetit: { cle: 'trouve-le-petit', texte: 'Trouve le petit' },
  regardeCestLe: { cle: 'regarde-cest-le', texte: "Regarde, c'est le" },
  cestLe: { cle: 'cest-le', texte: "C'est le" },
};

interface NiveauLettres extends Niveau {
  nbCartes: number;
}

type TypeMode = 'ecoute' | 'pareil' | 'minuscule';

interface ModeLettres extends Mode {
  type: TypeMode;
}

interface CarteLettre extends Carte {
  /** Toujours en majuscule, même si la carte montre une minuscule. */
  lettre: string;
}

export interface QuestionLettres extends QuestionCartes<CarteLettre> {
  type: TypeMode;
}

const CONSIGNES = {
  ecoute: {
    ecrite: 'Écoute et trouve la lettre !',
    parole: PHRASES.trouveLaLettre,
  },
  pareil: {
    ecrite: 'Trouve la même lettre :',
    parole: PHRASES.trouveLaMemeLettre,
  },
  minuscule: {
    ecrite: 'Trouve la petite lettre :',
    parole: PHRASES.trouveLePetit,
  },
};

export const LETTRES: Exercice<QuestionLettres, CarteLettre, NiveauLettres, ModeLettres> = {
  id: 'lettres',
  titre: 'Les lettres',
  emoji: '🅰️',
  categorie: 'lecture',
  classes: ['GS'],
  aide: "Reconnaître les lettres de l'alphabet : à l'oreille, à l'identique, ou de la majuscule à la minuscule.",
  nbQuestions: 10,
  paroles: [...Object.values(PHRASES), ...ALPHABET.map(paroleLettre)],
  modes: [
    { nom: "👂 J'écoute et je trouve", type: 'ecoute' },
    { nom: '👀 Je trouve la même lettre', type: 'pareil', simple: true },
    { nom: '🔤 De la majuscule à la minuscule', type: 'minuscule' },
  ],
  niveaux: [
    { nom: '⭐ Facile (3 lettres)', nbCartes: 3 },
    { nom: '⭐⭐ Moyen (4 lettres)', nbCartes: 4 },
    { nom: '⭐⭐⭐ Difficile (6 lettres)', nbCartes: 6 },
  ],

  creerGenerateur({ niveau: { nbCartes }, mode: { type } }, hasard) {
    const piocher = creerPioche(ALPHABET, hasard);
    const carte = (lettre: string): CarteLettre => ({
      affichage: type === 'minuscule' ? lettre.toLowerCase() : lettre,
      lettre,
    });
    return () => {
      const cible = piocher();
      const bonne = carte(cible);
      const intrus = melanger(
        ALPHABET.filter((lettre) => lettre !== cible),
        hasard,
      ).slice(0, nbCartes - 1);
      return {
        type,
        // En mode écoute, montrer la lettre donnerait la réponse
        modele: type === 'ecoute' ? null : { texte: cible, image: false },
        cartes: melanger([bonne, ...intrus.map(carte)], hasard),
        bonne,
        images: false,
      };
    };
  },

  consigne: ({ type, bonne }) => ({
    ecrite: CONSIGNES[type].ecrite,
    parlee: [CONSIGNES[type].parole, paroleLettre(bonne.lettre)],
  }),

  notion: ({ bonne }) => `la lettre ${bonne.lettre}`,

  corriger: ({ bonne }, carte) =>
    carte === bonne
      ? {
          juste: true,
          paroles: [PHRASES.cestLe, paroleLettre(bonne.lettre)],
        }
      : {
          juste: false,
          paroles: [NON_CEST_LE, paroleLettre(carte.lettre), ESSAIE_ENCORE],
        },

  indice: ({ type, bonne: { lettre } }) => ({
    ecrit:
      type === 'minuscule'
        ? `${lettre} s'écrit aussi ${lettre.toLowerCase()}`
        : `La lettre ressemble à ça : ${lettre}`,
    etapes: [{ paroles: [PHRASES.regardeCestLe, paroleLettre(lettre)] }],
  }),

  seuilIndice: ({ cartes }) => seuilSelonChoix(cartes.length),
};
