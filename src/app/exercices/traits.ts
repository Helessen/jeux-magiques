import { COULEURS } from '../donnees/couleurs';
import { Exercice, Mode, Niveau } from '../moteur/exercice';
import { entierAuHasard, melanger } from '../moteur/hasard';

const PHRASES = {
  plusGrand: { cle: 'trait-grand', texte: 'Montre-moi le plus grand trait.' },
  plusPetit: { cle: 'trait-petit', texte: 'Montre-moi le plus petit trait.' },
  cestLePlusGrand: { cle: 'cest-le-plus-grand', texte: "C'est le plus grand !" },
  cestLePlusPetit: { cle: 'cest-le-plus-petit', texte: "C'est le plus petit !" },
  unPlusGrand: { cle: 'un-plus-grand', texte: 'Non, il y en a un plus grand.' },
  unPlusPetit: { cle: 'un-plus-petit', texte: 'Non, il y en a un plus petit.' },
  posons: { cle: 'posons-les-traits', texte: 'Posons tous les traits par terre, pour comparer.' },
};

interface NiveauTraits extends Niveau {
  nbTraits: number;
  /** La différence entre deux traits, sur une hauteur de 100. */
  ecartMin: number;
  ecartMax: number;
  /** Les traits ne partent pas tous du sol : regarder le haut ne suffit plus. */
  decales: boolean;
}

interface ModeTraits extends Mode {
  type: 'grand' | 'petit';
}

export interface Trait {
  /** Sur 100, comme la hauteur de la case. */
  longueur: number;
  /** La distance au sol. */
  sol: number;
  couleur: string;
}

export interface QuestionTraits {
  type: 'grand' | 'petit';
  cartes: Trait[];
  bonne: Trait;
}

/** Ce que l'aide montre : tous les traits descendent au sol. */
export const AU_SOL = 'au-sol';

const PEINTURES = ['rouge', 'bleu', 'vert', 'orange', 'violet'].map(
  (nom) => COULEURS.find((c) => c.nom === nom)!.code,
);

const consigne = (type: QuestionTraits['type']) =>
  type === 'grand' ? PHRASES.plusGrand : PHRASES.plusPetit;

export const TRAITS: Exercice<QuestionTraits, Trait, NiveauTraits, ModeTraits> = {
  id: 'traits',
  titre: 'Le plus grand trait',
  emoji: '📏',
  categorie: 'maths',
  classes: ['PS', 'MS'],
  aide: "Comparer des longueurs. Aux niveaux suivants, les traits ne partent pas du même endroit : après une erreur, l'aide les pose tous au sol, comme on le ferait avec des baguettes.",
  nbQuestions: 8,
  paroles: Object.values(PHRASES),
  modes: [
    { nom: '⬆️ Le plus grand', type: 'grand' },
    { nom: '⬇️ Le plus petit', type: 'petit' },
  ],
  // Avec deux choix seulement, trois réussites de suite arrivent une fois sur huit par hasard
  reussitesPourMonter: 5,
  niveaux: [
    {
      nom: '⭐ Facile (2 traits)',
      nbTraits: 2,
      ecartMin: 35,
      ecartMax: 55,
      decales: false,
      deuxChoix: true,
    },
    {
      nom: '⭐⭐ Moyen (décalés)',
      nbTraits: 2,
      ecartMin: 20,
      ecartMax: 35,
      decales: true,
      deuxChoix: true,
    },
    { nom: '⭐⭐⭐ Difficile (3 traits)', nbTraits: 3, ecartMin: 13, ecartMax: 20, decales: true },
  ],

  creerGenerateur:
    ({ niveau: { nbTraits, ecartMin, ecartMax, decales }, mode: { type } }, hasard) =>
    () => {
      const longueurs = [entierAuHasard(80, 95, hasard)];
      while (longueurs.length < nbTraits) {
        longueurs.push(longueurs.at(-1)! - entierAuHasard(ecartMin, ecartMax, hasard));
      }
      const couleurs = melanger(PEINTURES, hasard);
      // Du plus grand au plus petit
      const traits = longueurs.map((longueur, i): Trait => ({
        longueur,
        sol: decales ? entierAuHasard(0, 100 - longueur, hasard) : 0,
        couleur: couleurs[i],
      }));
      return {
        type,
        cartes: melanger(traits, hasard),
        bonne: type === 'grand' ? traits[0] : traits.at(-1)!,
      };
    },

  consigne: ({ type }) => ({
    ecrite: type === 'grand' ? 'Quel est le plus grand trait ?' : 'Quel est le plus petit trait ?',
    parlee: [consigne(type)],
  }),

  notion: ({ type, cartes }) => `le plus ${type} de ${cartes.length} traits`,

  corriger({ type, bonne }, trait) {
    const grand = type === 'grand';
    return trait === bonne
      ? { juste: true, paroles: [grand ? PHRASES.cestLePlusGrand : PHRASES.cestLePlusPetit] }
      : { juste: false, paroles: [grand ? PHRASES.unPlusGrand : PHRASES.unPlusPetit] };
  },

  indice: ({ type }) => ({
    ecrit: 'Posons tous les traits par terre',
    etapes: [
      { paroles: [PHRASES.posons], cible: AU_SOL },
      { paroles: [consigne(type)], cible: AU_SOL },
    ],
  }),

  // Il reste peu de choix après une erreur : l'aide arrive tout de suite
  seuilIndice: () => 1,
};
