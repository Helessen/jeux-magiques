import { Cri, CRIS, SOSIES } from '../donnees/cris';
import { Carte, QuestionCartes } from '../moteur/cartes';
import { Exercice, MODE_UNIQUE, Niveau } from '../moteur/exercice';
import { creerPioche, melanger } from '../moteur/hasard';
import { direLesCartes, seuilSelonChoix } from '../moteur/indice';
import { ESSAIE_ENCORE, NON_CA_CEST } from '../moteur/paroles';

const PHRASES = {
  quiFaitCeCri: { cle: 'qui-fait-ce-cri', texte: 'Écoute bien ! Quel animal entends-tu ?' },
  cestBien: { cle: 'cest-bien', texte: "C'est bien" },
};

interface NiveauCris extends Niveau {
  /** Le nombre d'animaux utilisés, en commençant par les plus connus. */
  connus: number;
  nbCartes: number;
}

export interface CarteCri extends Carte {
  animal: Cri;
}

export type QuestionCris = QuestionCartes<CarteCri>;

const carte = (animal: Cri): CarteCri => ({ affichage: animal.emoji, animal });

export const CRIS_ANIMAUX: Exercice<QuestionCris, CarteCri, NiveauCris> = {
  id: 'cris',
  titre: 'Les cris des animaux',
  emoji: '🐮',
  categorie: 'lecture',
  classes: ['PS', 'MS'],
  aide: "Écouter le cri d'un animal et toucher son image. Quand l'enfant se trompe, il entend le cri de l'animal choisi, pour comparer.",
  nbQuestions: 8,
  paroles: [...Object.values(PHRASES), ...CRIS.map((c) => c.parole)],
  modes: [MODE_UNIQUE],
  niveaux: [
    { nom: '⭐ Facile (2 images)', connus: 4, nbCartes: 2, deuxChoix: true },
    { nom: '⭐⭐ Moyen (3 images)', connus: 6, nbCartes: 3 },
    { nom: '⭐⭐⭐ Difficile (5 images)', connus: 8, nbCartes: 5 },
  ],

  creerGenerateur({ niveau: { connus, nbCartes } }, hasard) {
    const animaux = CRIS.slice(0, connus);
    const piocher = creerPioche(animaux, hasard);
    return () => {
      const cible = piocher();
      const autres = melanger(
        animaux.filter((a) => a !== cible && a.nom !== SOSIES[cible.nom]),
        hasard,
      );
      // Le coq et la poule ne peuvent pas non plus être tous les deux de fausses réponses
      const fausses = autres.filter(
        (a, i) => !autres.slice(0, i).some((b) => b.nom === SOSIES[a.nom]),
      );
      const bonne = carte(cible);
      return {
        modele: null,
        cartes: melanger([bonne, ...fausses.slice(0, nbCartes - 1).map(carte)], hasard),
        bonne,
        images: true,
      };
    };
  },

  consigne: ({ bonne }) => ({
    ecrite: 'Quel animal entends-tu ? (écoute bien 🔊)',
    parlee: [PHRASES.quiFaitCeCri, bonne.animal.cri],
  }),

  notion: ({ bonne }) => `le cri : ${bonne.animal.nom}`,

  corriger: ({ bonne }, choisie) =>
    choisie === bonne
      ? { juste: true, paroles: [PHRASES.cestBien, bonne.animal.parole] }
      : {
          juste: false,
          paroles: [NON_CA_CEST, choisie.animal.parole, choisie.animal.cri, ESSAIE_ENCORE],
        },

  indice: ({ cartes, bonne }, erreurs) => ({
    ecrit: 'Écoute le nom de chaque animal',
    etapes: direLesCartes(cartes, erreurs, (c) => c.animal.parole, [
      PHRASES.quiFaitCeCri,
      bonne.animal.cri,
    ]),
  }),

  seuilIndice: ({ cartes }) => seuilSelonChoix(cartes.length),
};
