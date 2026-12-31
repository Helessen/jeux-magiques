import { COULEURS } from '../donnees/couleurs';
import { AMBIGUES, Forme, FORMES, paroleForme } from '../donnees/formes';
import { Exercice, Mode, Niveau, Parole } from '../moteur/exercice';
import { Figure, QuestionFigures } from '../moteur/figures';
import { creerPioche, elementAuHasard, Hasard, melanger } from '../moteur/hasard';
import { direLesCartes, seuilSelonChoix } from '../moteur/indice';
import { ESSAIE_ENCORE, NON_CA_CEST } from '../moteur/paroles';

const PHRASES = {
  montreMoi: { cle: 'montre-moi', texte: 'Montre-moi' },
  memeForme: { cle: 'meme-forme', texte: 'Trouve la même forme.' },
  cestBien: { cle: 'cest-bien', texte: "C'est bien" },
};

interface NiveauFormes extends Niveau {
  /** Le nombre de formes utilisées, en commençant par les plus connues. */
  connues: number;
  nbCartes: number;
  /** Des couleurs différentes : c'est la forme qui compte. */
  colorees: boolean;
  /** Penchées, plus ou moins grandes. */
  variees: boolean;
}

interface ModeFormes extends Mode {
  type: 'pareil' | 'ecoute';
}

export interface CarteForme extends Figure {
  forme: Forme;
}

export type QuestionFormes = QuestionFigures<CarteForme>;

/** Le blanc se verrait mal sur une carte blanche. */
const PEINTURES = COULEURS.filter((c) => c.nom !== 'blanc').map((c) => c.code);

const dessiner = (forme: Forme, couleur: string, variee: boolean, hasard: Hasard): CarteForme => ({
  nom: forme.nom,
  contour: forme.contour,
  forme,
  couleur,
  ...(variee && {
    angle: elementAuHasard(forme.angles, hasard),
    taille: elementAuHasard([0.6, 0.72, 0.85], hasard),
  }),
});

const question = ({ modele, bonne }: QuestionFormes): Parole[] =>
  modele ? [PHRASES.memeForme] : [PHRASES.montreMoi, paroleForme(bonne.forme)];

export const LES_FORMES: Exercice<QuestionFormes, CarteForme, NiveauFormes, ModeFormes> = {
  id: 'formes',
  titre: 'Les formes',
  emoji: '🔷',
  categorie: 'maths',
  classes: ['PS', 'MS'],
  aide: 'Distinguer les formes : retrouver la même, puis celle dont on entend le nom. Aux niveaux suivants, la couleur, la taille et la position changent : seule la forme compte.',
  nbQuestions: 8,
  paroles: [...Object.values(PHRASES), ...FORMES.map(paroleForme)],
  modes: [
    { nom: '👀 Trouve la même forme', type: 'pareil', simple: true },
    { nom: '👂 Montre-moi la forme', type: 'ecoute' },
  ],
  niveaux: [
    { nom: '⭐ Facile (3 formes)', connues: 5, nbCartes: 3, colorees: false, variees: false },
    { nom: '⭐⭐ Moyen (4 formes)', connues: 7, nbCartes: 4, colorees: true, variees: false },
    { nom: '⭐⭐⭐ Difficile (penchées)', connues: 8, nbCartes: 5, colorees: true, variees: true },
  ],

  creerGenerateur({ niveau: { connues, nbCartes, colorees, variees }, mode: { type } }, hasard) {
    const formes = FORMES.slice(0, connues);
    const piocher = creerPioche(formes, hasard);
    return () => {
      const cible = piocher();
      const autres = melanger(
        formes.filter((f) => f !== cible && f.nom !== AMBIGUES[cible.nom]),
        hasard,
      ).slice(0, nbCartes - 1);
      const [duModele, ...peintures] = melanger(PEINTURES, hasard);
      const couleur = (i: number) => (colorees ? peintures[i] : duModele);
      const [bonne, ...fausses] = [cible, ...autres].map((forme, i) =>
        dessiner(forme, couleur(i), variees, hasard),
      );
      return {
        modele: type === 'pareil' ? dessiner(cible, duModele, false, hasard) : null,
        cartes: melanger([bonne, ...fausses], hasard),
        bonne,
      };
    };
  },

  consigne: (q) => ({
    ecrite: q.modele ? 'Trouve la même forme !' : 'Montre-moi… (écoute bien 🔊)',
    parlee: question(q),
  }),

  notion: ({ bonne }) => bonne.nom,

  corriger: ({ bonne }, choisie) =>
    choisie === bonne
      ? { juste: true, paroles: [PHRASES.cestBien, paroleForme(bonne.forme)] }
      : { juste: false, paroles: [NON_CA_CEST, paroleForme(choisie.forme), ESSAIE_ENCORE] },

  indice: (q, erreurs) => ({
    ecrit: q.modele ? 'Regarde bien les bords et les pointes' : 'Écoute le nom de chaque forme',
    etapes: direLesCartes(q.cartes, erreurs, (c) => paroleForme(c.forme), [
      PHRASES.montreMoi,
      paroleForme(q.bonne.forme),
    ]),
  }),

  seuilIndice: ({ cartes }) => seuilSelonChoix(cartes.length),
};
