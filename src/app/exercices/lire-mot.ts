import { Mot, MOTS, paroleMot, paroleNom } from '../donnees/mots';
import { QuestionCartes } from '../moteur/cartes';
import { Exercice, Mode, Niveau } from '../moteur/exercice';
import { creerPioche, melanger } from '../moteur/hasard';
import { direLesCartes, lentement, seuilSelonChoix } from '../moteur/indice';
import { ECOUTE_LENTEMENT, ESSAIE_ENCORE, NON_CA_CEST } from '../moteur/paroles';
import { carteMot, CarteMot } from './cartes-mots';

const PHRASES = {
  lisLeMot: { cle: 'lis-le-mot', texte: 'Lis le mot, puis trouve son image.' },
  trouveOuEstEcrit: { cle: 'trouve-ou-est-ecrit', texte: 'Trouve où est écrit' },
  cestEcrit: { cle: 'cest-ecrit', texte: "C'est écrit" },
  nonCestEcrit: { cle: 'non-cest-ecrit', texte: "Non, là, c'est écrit" },
};

interface NiveauMot extends Niveau {
  mots: readonly Mot[];
  nbCartes: number;
  /** Les autres mots commencent, si possible, par la même lettre : il faut tout lire. */
  ressemblants: boolean;
}

interface ModeMot extends Mode {
  /** Vrai : un mot écrit et des images. Faux : une image et des mots écrits. */
  images: boolean;
}

export interface QuestionMot extends QuestionCartes<CarteMot> {
  mot: Mot;
}

const motsDe = (liste: string): Mot[] => {
  const voulus = liste.split(' ');
  return MOTS.filter(({ mot }) => voulus.includes(mot));
};

/** Chaque lettre se prononce, sauf parfois le « e » de la fin. */
const MOTS_SIMPLES = motsDe('moto vélo lune dé tomate banane robe fusée bus île');

/** Deux lettres pour un son, une consonne double, ou deux consonnes qui se suivent. */
const MOTS_A_SONS = motsDe(
  'lapin sapin mouton vache bouche poule bonbon ballon panda cochon tortue hibou voiture pantalon pomme carotte livre',
);

/** Des lettres muettes, et des sons plus rares comme « eau » ou « ph ». */
const MOTS_DIFFICILES = motsDe(
  'chat loup souris robot lit riz nez dent renard canard serpent chocolat chapeau château bateau gâteau cadeau marteau maison poisson poussin parapluie étoile éléphant oiseau train pain main fleur dragon',
);

export const LIRE_MOT: Exercice<QuestionMot, CarteMot, NiveauMot, ModeMot> = {
  id: 'lire-mot',
  titre: 'Lire un mot',
  emoji: '👀',
  categorie: 'lecture',
  classes: ['CP'],
  aide: 'Lire un mot en entier et le comprendre. Laisse le temps de déchiffrer, syllabe par syllabe, sans lire à la place de ton enfant.',
  nbQuestions: 10,
  paroles: [
    ...Object.values(PHRASES),
    ...[...MOTS_SIMPLES, ...MOTS_A_SONS, ...MOTS_DIFFICILES].flatMap((mot) => [
      paroleMot(mot),
      paroleNom(mot),
    ]),
  ],
  modes: [
    { nom: "🖼️ Je lis et je trouve l'image", images: true },
    { nom: '🔤 Je trouve le mot écrit', images: false },
  ],
  niveaux: [
    { nom: '⭐ Facile (moto, lune…)', mots: MOTS_SIMPLES, nbCartes: 3, ressemblants: false },
    { nom: '⭐⭐ Moyen (lapin, vache…)', mots: MOTS_A_SONS, nbCartes: 4, ressemblants: true },
    {
      nom: '⭐⭐⭐ Difficile (chat, bateau…)',
      mots: MOTS_DIFFICILES,
      nbCartes: 4,
      ressemblants: true,
    },
  ],

  creerGenerateur({ niveau: { mots, nbCartes, ressemblants }, mode: { images } }, hasard) {
    const piocher = creerPioche(mots, hasard);
    const carte = (mot: Mot): CarteMot => ({
      ...carteMot(mot),
      affichage: images ? mot.emoji : mot.mot,
    });
    return () => {
      const mot = piocher();
      const autres = melanger(
        mots.filter((m) => m !== mot),
        hasard,
      );
      if (ressemblants) {
        const memeLettre = (m: Mot) => Number(m.mot[0] === mot.mot[0]);
        autres.sort((a, b) => memeLettre(b) - memeLettre(a));
      }
      const bonne = carte(mot);
      return {
        mot,
        modele: { texte: images ? mot.mot : mot.emoji, image: !images },
        cartes: melanger([bonne, ...autres.slice(0, nbCartes - 1).map(carte)], hasard),
        bonne,
        images,
      };
    };
  },

  consigne: ({ mot, images }) =>
    images
      ? // Dire le mot donnerait la réponse : c'est à l'enfant de le lire
        { ecrite: 'Lis le mot, puis trouve son image :', parlee: [PHRASES.lisLeMot] }
      : { ecrite: 'Où est écrit ce mot ?', parlee: [PHRASES.trouveOuEstEcrit, paroleMot(mot)] },

  notion: ({ mot }) => `le mot « ${mot.mot} »`,

  corriger({ bonne, images }, reponse) {
    if (reponse === bonne) {
      return { juste: true, paroles: [PHRASES.cestEcrit, paroleMot(bonne.mot)] };
    }
    return {
      juste: false,
      paroles: images
        ? [NON_CA_CEST, paroleNom(reponse.mot), ESSAIE_ENCORE]
        : [PHRASES.nonCestEcrit, paroleMot(reponse.mot), ESSAIE_ENCORE],
    };
  },

  indice: ({ mot, cartes, images }, erreurs) =>
    images
      ? {
          ecrit: 'Lis avec moi, lentement',
          etapes: [{ paroles: [ECOUTE_LENTEMENT, lentement(paroleMot(mot))] }],
        }
      : {
          ecrit: 'Écoute chaque mot',
          etapes: direLesCartes(cartes, erreurs, (carte) => lentement(paroleMot(carte.mot)), [
            PHRASES.trouveOuEstEcrit,
            paroleMot(mot),
          ]),
        },

  seuilIndice: ({ cartes }) => seuilSelonChoix(cartes.length),
};
