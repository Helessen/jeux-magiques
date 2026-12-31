import { COLLIER, Perle, QuestionCollier } from '../exercices/collier';
import { melanger } from '../moteur/hasard';

/**
 * Des couleurs vives, sans orange : à l'ombre, il ressemble à du marron, et de loin à du jaune. Le
 * vert est clair et le rouge foncé, pour un enfant qui les distingue mal.
 */
export const COULEURS_DALLES: readonly Perle[] = [
  { nom: 'rouge', couleur: '#d92626' },
  { nom: 'bleu', couleur: '#1971e0' },
  { nom: 'vert', couleur: '#66d95c' },
  { nom: 'jaune', couleur: '#ffe14d' },
  { nom: 'violet', couleur: '#8a35c2' },
];

/** Deux tours du motif le plus long : au-delà, les dalles deviennent trop petites. */
export const DALLES_MAX = 8;

const enDalles = (question: QuestionCollier, couleurs: readonly Perle[]): QuestionCollier => {
  const changer = (perle: Perle) => couleurs[question.choix.indexOf(perle)];
  return {
    motif: question.motif,
    perles: question.perles.slice(-DALLES_MAX).map(changer),
    suivante: changer(question.suivante),
    choix: question.choix.map(changer),
  };
};

/** Les règles du collier de perles, avec les couleurs des dalles. */
export const DALLES: typeof COLLIER = {
  ...COLLIER,
  creerGenerateur(options, hasard) {
    const piocher = COLLIER.creerGenerateur(options, hasard);
    return () => enDalles(piocher(), melanger([...COULEURS_DALLES], hasard));
  },
};
