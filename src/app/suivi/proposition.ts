import { Revision } from './bases';
import { Classe } from '../moteur/classe';
import { Planning, PLANNING_VIDE } from './planning';
import { BilanDomaine, JeuSuivi, jeuxATravailler } from './points';
import { taux } from './statistiques';

/** Du lundi au vendredi : le week-end reste libre. */
const JOURS_PROPOSES = 5;
/** Assez pour varier d'un jour à l'autre, assez peu pour revoir chaque jeu dans la semaine. */
const JEUX_A_TRAVAILLER = 3; // un de plus s'il y a des bases à revoir

export interface Proposition {
  planning: Planning;
  /** Les jeux à travailler, puis ceux qui terminent chaque séance sur une réussite. */
  travail: string[];
  plaisir: string[];
}

/** Les plus jeunes ont surtout besoin de manipuler : deux jeux par jour leur suffisent. */
const jeuxParJour = (classe: Classe | undefined): number =>
  classe === 'PS' || classe === 'MS' ? 2 : 3;

/**
 * Propose une semaine à partir du bilan, avec les jeux de la classe de l'enfant, ou null s'il n'a
 * pas encore assez joué. Un jeu qui reste difficile est précédé de sa base à revoir. Chaque jour finit par un jeu réussi, pour garder l'envie de jouer.
 */
export const proposerPlanning = (
  bilans: readonly BilanDomaine[],
  jeux: readonly JeuSuivi[],
  classe: Classe | undefined,
  revisions: readonly Revision[] = [],
): Proposition | null => {
  if (bilans.every((b) => b.etat === 'inconnu') || jeux.length < 2) return null;
  const connus = new Map(bilans.flatMap((b) => b.jeux).map((jeu) => [jeu.id, jeu]));
  const ids = jeux.map((jeu) => jeu.id);
  const questions = (id: string) => connus.get(id)?.compte.questions ?? 0;
  const reussite = (id: string) => (connus.has(id) ? taux(connus.get(id)!.compte) : 0);
  const estReussi = (id: string) => ['en-progres', 'a-l-aise'].includes(connus.get(id)?.etat ?? '');

  // D'abord les jeux difficiles, puis les moins joués, en commençant par le domaine à travailler
  const difficiles = bilans
    .flatMap(jeuxATravailler)
    .sort((a, b) => taux(a.compte) - taux(b.compte))
    .map((jeu) => jeu.id)
    .filter((id) => ids.includes(id))
    .flatMap((id) => [...revisions.filter((r) => r.jeu === id).map((r) => r.base), id]);
  const enDifficulte = bilans.filter((b) => b.etat === 'a-travailler').map((b) => b.categorie);
  const priorite = ({ id, categorie }: JeuSuivi) =>
    (enDifficulte.includes(categorie) ? 0 : 2) + (estReussi(id) ? 1 : 0);
  const autres = jeux
    .filter((jeu) => !difficiles.includes(jeu.id))
    .sort((a, b) => priorite(a) - priorite(b) || questions(a.id) - questions(b.id))
    .map((jeu) => jeu.id);
  const travail = [...new Set([...difficiles, ...autres])].slice(
    0,
    Math.min(JEUX_A_TRAVAILLER + (revisions.length > 0 ? 1 : 0), jeux.length - 1),
  );

  const restants = ids.filter((id) => !travail.includes(id));
  const reussis = restants.filter(estReussi).sort((a, b) => reussite(b) - reussite(a));
  const plaisir = (
    reussis.length > 0 ? reussis : restants.sort((a, b) => reussite(b) - reussite(a))
  ).slice(0, JOURS_PROPOSES);

  const parJour = Math.min(jeuxParJour(classe) - 1, travail.length);
  return {
    planning: PLANNING_VIDE.map((_, jour) =>
      jour < JOURS_PROPOSES
        ? [
            ...Array.from(
              { length: parJour },
              (_, i) => travail[(jour * parJour + i) % travail.length],
            ),
            plaisir[jour % plaisir.length],
          ]
        : [],
    ),
    travail,
    plaisir,
  };
};
