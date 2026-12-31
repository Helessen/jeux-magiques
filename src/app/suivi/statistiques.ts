import { Seance } from './seance';
import { Seuils } from './seuils';

/** Une notion est signalée si elle a été vue assez souvent, et rarement réussie du premier coup. */
export const VUES_MINIMUM = 3;

export interface Compte {
  questions: number;
  /** Questions trouvées du premier coup. */
  reussies: number;
  /** En millisecondes. */
  duree: number;
}

export interface StatJeu extends Compte {
  exercice: string;
  mode: string | null;
  parties: number;
}

export interface Difficulte {
  exercice: string;
  mode: string | null;
  notion: string;
  questions: number;
  reussies: number;
}

export const taux = ({ questions, reussies }: Pick<Compte, 'questions' | 'reussies'>): number =>
  questions === 0 ? 0 : reussies / questions;

export const pourcentage = (compte: Pick<Compte, 'questions' | 'reussies'>): string =>
  `${Math.round(taux(compte) * 100)} %`;

export const compter = (seances: readonly Seance[]): Compte => {
  const resultats = seances.flatMap((seance) => seance.resultats);
  return {
    questions: resultats.length,
    reussies: resultats.filter((r) => r.erreurs === 0).length,
    duree: resultats.reduce((total, r) => total + r.duree, 0),
  };
};

/** Regroupe des éléments qui partagent la même clé. */
const grouper = <T>(elements: readonly T[], cle: (element: T) => string): T[][] => {
  const groupes = new Map<string, T[]>();
  for (const element of elements) {
    const groupe = groupes.get(cle(element));
    if (groupe) groupe.push(element);
    else groupes.set(cle(element), [element]);
  }
  return [...groupes.values()];
};

/** Un compte par jeu et par mode, du moins réussi au plus réussi. */
export const compterParJeu = (seances: readonly Seance[]): StatJeu[] =>
  grouper(seances, (s) => JSON.stringify([s.exercice, s.mode]))
    .map((groupe) => ({
      exercice: groupe[0].exercice,
      mode: groupe[0].mode,
      parties: groupe.length,
      ...compter(groupe),
    }))
    .sort((a, b) => taux(a) - taux(b));

/** Ce que l'enfant rate souvent, du plus difficile au moins difficile. */
export const trouverDifficultes = (
  seances: readonly Seance[],
  { travailler }: Seuils,
): Difficulte[] => {
  const questions = seances.flatMap(({ exercice, mode, resultats }) =>
    resultats.map(({ notion, erreurs }) => ({ exercice, mode, notion, erreurs })),
  );
  return grouper(questions, (q) => JSON.stringify([q.exercice, q.mode, q.notion]))
    .map((groupe) => ({
      exercice: groupe[0].exercice,
      mode: groupe[0].mode,
      notion: groupe[0].notion,
      questions: groupe.length,
      reussies: groupe.filter((q) => q.erreurs === 0).length,
    }))
    .filter((d) => d.questions >= VUES_MINIMUM && taux(d) < travailler)
    .sort((a, b) => taux(a) - taux(b) || b.questions - a.questions);
};
