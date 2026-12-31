import { debutDuJour } from './dates';
import { Seance } from './seance';

/**
 * Une question ratée revient 1 jour plus tard, puis 3 jours après, puis 7. Réussie à chaque fois,
 * elle est considérée comme acquise. Une nouvelle erreur fait repartir du début.
 */
export const INTERVALLES = [1, 3, 7];

interface Revision {
  /** Position dans INTERVALLES. */
  etape: number;
  prochaine: Date;
}

const planifier = (etape: number, depuis: Date): Revision => ({
  etape,
  prochaine: debutDuJour(depuis, INTERVALLES[etape]),
});

/** Ce qu'il faut revoir ce jour-là dans un jeu, en commençant par ce qui attend depuis longtemps. */
export const notionsARevoir = (
  seances: readonly Seance[],
  exercice: string,
  mode: string | null,
  jour: Date,
): string[] => {
  const revisions = new Map<string, Revision>();
  const duJeu = seances
    .filter((s) => s.exercice === exercice && s.mode === mode)
    .sort((a, b) => a.debut - b.debut);
  for (const seance of duJeu) {
    const date = new Date(seance.debut);
    for (const { notion, erreurs } of seance.resultats) {
      const revision = revisions.get(notion);
      if (erreurs > 0) {
        revisions.set(notion, planifier(0, date));
      } else if (revision && date >= revision.prochaine) {
        const etape = revision.etape + 1;
        if (etape < INTERVALLES.length) revisions.set(notion, planifier(etape, date));
        else revisions.delete(notion);
      }
    }
  }
  return [...revisions]
    .filter(([, revision]) => revision.prochaine <= jour)
    .sort(([, a], [, b]) => a.prochaine.getTime() - b.prochaine.getTime())
    .map(([notion]) => notion);
};
