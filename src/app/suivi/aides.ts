import { modeEnregistre } from '../moteur/exercice';
import { Revision } from './bases';
import { BilanDomaine, BilanJeu, JeuSuivi } from './points';
import { estFinie, Seance } from './seance';
import { compter, taux } from './statistiques';

/** Une partie arrêtée après une ou deux questions ne dit rien. */
const QUESTIONS_MINIMUM = 5;

/** Par domaine, à l'écran et dans le PDF : au-delà, ce serait trop à la fois. */
export const AIDES_AFFICHEES = 2;

/** Ce que l'adulte peut proposer à un enfant qui n'y arrive pas. */
export interface Aide {
  jeu: string;
  /** Les premiers essais sont très difficiles, ou le jeu le reste malgré l'entraînement. */
  raison: 'premiers-essais' | 'bloque';
  /** Le jeu dont l'activité avec de vrais objets est conseillée : la base s'il y en a une. */
  activite: string;
  /** Le jeu d'une classe précédente à reprendre. */
  base?: string;
  /** Un réglage plus simple du même jeu, s'il en existe un que l'enfant n'utilise pas déjà. */
  plusSimple?: { genre: 'mode' | 'niveau'; nom: string };
}

/** Le niveau automatique descend tout seul : un niveau n'est conseillé que si l'adulte l'a imposé. */
const reglagePlusSimple = (
  { niveaux, modes }: JeuSuivi,
  { automatique, niveau, mode }: Seance,
): Aide['plusSimple'] => {
  const rang = niveaux.findIndex((n) => n.nom === niveau);
  if (!automatique && rang > 0) return { genre: 'niveau', nom: niveaux[rang - 1].nom };
  const simple = modes?.find((m) => m.simple);
  return simple && modeEnregistre(simple) !== mode ? { genre: 'mode', nom: simple.nom } : undefined;
};

/** Vrai tant qu'aucune partie n'a dépassé ce seuil, 30 % au départ : il manque sans doute de comprendre quoi faire. */
const debutDifficile = (parties: readonly Seance[], seuil: number): boolean =>
  parties.some((s) => estFinie(s) || s.resultats.length >= QUESTIONS_MINIMUM) &&
  parties.every((s) => taux(compter([s])) <= seuil);

/**
 * Pour chaque domaine, les jeux où l'enfant bloque, puis ceux dont les premiers essais sont très
 * difficiles. Il faut toutes les parties de l'enfant, pas seulement celles du dernier mois.
 */
export const trouverAides = (
  bilans: readonly BilanDomaine[],
  revisions: readonly Revision[],
  seances: readonly Seance[],
  jeux: readonly JeuSuivi[],
  premiersEssais: number,
): Aide[] => {
  const partiesDe = (id: string) =>
    seances
      .filter((s) => s.exercice === id && s.resultats.length > 0)
      .sort((a, b) => a.debut - b.debut);
  const bloque = ({ id }: BilanJeu): Aide => {
    const base = revisions.find((r) => r.jeu === id)?.base;
    const jeu = jeux.find((j) => j.id === id)!;
    const derniere = partiesDe(id).at(-1)!;
    return {
      jeu: id,
      raison: 'bloque',
      activite: base ?? id,
      base,
      plusSimple: reglagePlusSimple(jeu, derniere),
    };
  };
  return bilans.flatMap((domaine) => {
    const bloques = domaine.jeux.filter((jeu) => jeu.persiste);
    const debuts = domaine.jeux.filter(
      (jeu) => !jeu.persiste && debutDifficile(partiesDe(jeu.id), premiersEssais),
    );
    return [
      ...bloques.map(bloque),
      ...debuts.map(({ id }): Aide => ({ jeu: id, raison: 'premiers-essais', activite: id })),
    ];
  });
};

/** Les mots de ces conseils, à l'écran et dans le PDF. L'activité avec de vrais objets d'abord. */
export const expliquerAide = (
  { jeu, raison, activite, base, plusSimple }: Aide,
  nommer: (id: string) => string,
): { titre: string; conseils: string[] } => {
  if (raison === 'premiers-essais') {
    return {
      titre: `Premiers essais difficiles dans « ${nommer(jeu)} »`,
      conseils: [
        "C'est fréquent au début. Revois la pratique avec l'enfant, avec de vrais objets, avant de revenir au jeu.",
      ],
    };
  }
  const conseils = [
    base
      ? `Un jeu d'une classe précédente : « ${nommer(base)} », d'abord avec de vrais objets, puis à l'écran`
      : `Avec de vrais objets : l'activité « ${nommer(activite)} »`,
  ];
  if (plusSimple) {
    conseils.push(
      `Plus simple, dans les réglages du jeu : le ${plusSimple.genre} « ${plusSimple.nom} »`,
    );
  }
  return { titre: `Pour aider dans « ${nommer(jeu)} »`, conseils };
};
