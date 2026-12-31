import { Couleur, COULEURS, ObjetColore, OBJETS_COLORES, paroleCouleur } from '../donnees/couleurs';
import { Exercice, Mode, Niveau, Parole } from '../moteur/exercice';
import { Figure, QuestionFigures } from '../moteur/figures';
import { creerPioche, melanger } from '../moteur/hasard';
import { direLesCartes, seuilSelonChoix } from '../moteur/indice';
import { ESSAIE_ENCORE, NON_CA_CEST } from '../moteur/paroles';

const PHRASES = {
  montreCouleur: { cle: 'montre-couleur', texte: 'Montre-moi la couleur' },
  quelleCouleur: { cle: 'quelle-couleur', texte: 'De quelle couleur est' },
  cestLaCouleur: { cle: 'cest-la-couleur', texte: "C'est la couleur" },
};

interface NiveauCouleurs extends Niveau {
  /** Le nombre de couleurs utilisées, en commençant par les plus connues. */
  connues: number;
  nbCartes: number;
}

interface ModeCouleurs extends Mode {
  type: 'ecoute' | 'objet';
}

export interface CarteCouleur extends Figure {
  teinte: Couleur;
}

export interface QuestionCouleurs extends QuestionFigures<CarteCouleur> {
  objet: ObjetColore | null;
}

const TACHE =
  'M50 6C64 4 68 16 80 20C94 25 96 38 90 50C86 60 94 72 84 84C74 95 62 86 50 92C38 98 24 94 17 83C10 72 16 62 8 50C1 38 10 24 23 20C34 16 38 8 50 6Z';

const carte = (teinte: Couleur): CarteCouleur => ({
  nom: teinte.nom,
  contour: TACHE,
  couleur: teinte.code,
  teinte,
});

const question = ({ objet, bonne }: QuestionCouleurs): Parole[] =>
  objet
    ? [PHRASES.quelleCouleur, objet.parole]
    : [PHRASES.montreCouleur, paroleCouleur(bonne.teinte)];

export const LES_COULEURS: Exercice<QuestionCouleurs, CarteCouleur, NiveauCouleurs, ModeCouleurs> =
  {
    id: 'couleurs',
    titre: 'Les couleurs',
    emoji: '🎨',
    categorie: 'lecture',
    classes: ['PS', 'MS'],
    aide: "Reconnaître une couleur dont on entend le nom, ou retrouver la couleur d'un objet connu.",
    nbQuestions: 8,
    paroles: [
      ...Object.values(PHRASES),
      ...COULEURS.map(paroleCouleur),
      ...OBJETS_COLORES.map((objet) => objet.parole),
    ],
    modes: [
      { nom: '👂 Montre-moi la couleur', type: 'ecoute', simple: true },
      { nom: "🍓 La couleur d'un objet", type: 'objet' },
    ],
    niveaux: [
      { nom: '⭐ Facile (4 couleurs)', connues: 4, nbCartes: 3 },
      { nom: '⭐⭐ Moyen (8 couleurs)', connues: 8, nbCartes: 4 },
      { nom: '⭐⭐⭐ Difficile (11 couleurs)', connues: 11, nbCartes: 6 },
    ],

    creerGenerateur({ niveau: { connues, nbCartes }, mode: { type } }, hasard) {
      const couleurs = COULEURS.slice(0, connues);
      const piocherCouleur = creerPioche(couleurs, hasard);
      const piocherObjet = creerPioche(
        OBJETS_COLORES.filter((o) => couleurs.some((c) => c.nom === o.couleur)),
        hasard,
      );
      return () => {
        const objet = type === 'objet' ? piocherObjet() : null;
        const cible = objet ? couleurs.find((c) => c.nom === objet.couleur)! : piocherCouleur();
        const autres = melanger(
          couleurs.filter((c) => c !== cible),
          hasard,
        ).slice(0, nbCartes - 1);
        const bonne = carte(cible);
        return {
          objet,
          modele: objet?.emoji ?? null,
          cartes: melanger([bonne, ...autres.map(carte)], hasard),
          bonne,
        };
      };
    },

    consigne: (q) => ({
      ecrite: q.objet ? 'De quelle couleur est-ce ?' : 'Montre-moi la couleur… (écoute bien 🔊)',
      parlee: question(q),
    }),

    notion: ({ bonne }) => `la couleur ${bonne.nom}`,

    corriger: ({ bonne }, choisie) =>
      choisie === bonne
        ? { juste: true, paroles: [PHRASES.cestLaCouleur, paroleCouleur(bonne.teinte)] }
        : { juste: false, paroles: [NON_CA_CEST, paroleCouleur(choisie.teinte), ESSAIE_ENCORE] },

    indice: (q, erreurs) => ({
      ecrit: 'Écoute le nom de chaque couleur',
      etapes: direLesCartes(q.cartes, erreurs, (c) => paroleCouleur(c.teinte), question(q)),
    }),

    seuilIndice: ({ cartes }) => seuilSelonChoix(cartes.length),
  };
