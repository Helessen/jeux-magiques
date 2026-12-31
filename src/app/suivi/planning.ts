import { JOURS, memeJour } from './dates';
import { estFinie, Seance } from './seance';

/** Pour chaque jour de la semaine, du lundi au dimanche, les identifiants des jeux prévus. */
export type Planning = string[][];

export const PLANNING_VIDE: Planning = JOURS.map(() => []);

/** Ajoute le jeu ce jour-là, ou le retire s'il était déjà prévu. */
export const basculer = (planning: Planning, jour: number, jeu: string): Planning =>
  planning.map((jeux, i) => {
    if (i !== jour) return jeux;
    return jeux.includes(jeu) ? jeux.filter((id) => id !== jeu) : [...jeux, jeu];
  });

/** Les jeux dont au moins une partie a été jouée jusqu'au bout ce jour-là. */
export const jeuxFinisLe = (seances: readonly Seance[], jour: Date): Set<string> =>
  new Set(
    seances.filter((s) => memeJour(new Date(s.debut), jour) && estFinie(s)).map((s) => s.exercice),
  );

/**
 * Avec l'option « Seulement les jeux prévus » : les seuls jeux ouverts, ou null si tous le sont.
 * Tout est ouvert un jour où rien n'est prévu, et dès que les jeux prévus sont terminés.
 */
export const jeuxOuverts = (
  prevus: readonly string[],
  finis: ReadonlySet<string>,
): ReadonlySet<string> | null => (prevus.every((id) => finis.has(id)) ? null : new Set(prevus));
