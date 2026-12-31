import { Exercice, Niveau } from './exercice';

export type Classe = 'PS' | 'MS' | 'GS' | 'CP';

/** Dans l'ordre où l'enfant les traverse. */
export const CLASSES: readonly { id: Classe; nom: string }[] = [
  { id: 'PS', nom: 'Petite section' },
  { id: 'MS', nom: 'Moyenne section' },
  { id: 'GS', nom: 'Grande section' },
  { id: 'CP', nom: 'CP' },
];

/** Un jeu sans classe précisée convient à tous, et un enfant sans classe voit tous les jeux. */
export const convient = (
  { classes }: Pick<Exercice, 'classes'>,
  classe: Classe | undefined,
): boolean => !classes || !classe || classes.includes(classe);

/** Les niveaux ouverts à un enfant : en grande section, certains jeux s'arrêtent à 10. */
export const niveauxPour = <N extends Niveau>(
  niveaux: readonly N[],
  classe: Classe | undefined,
): readonly N[] => niveaux.filter((niveau) => convient(niveau, classe));

/**
 * Les classes dont les jeux restent proposés à côté : de quoi réviser ou prendre de l'avance.
 * La grande section garde aussi ceux de petite section, comme « Où est mon prénom ? ».
 * Un enfant de petite section ne voit pas les jeux de lecture du CP.
 */
const VOISINES: Record<Classe, readonly Classe[]> = {
  PS: ['MS'],
  MS: ['PS', 'GS'],
  GS: ['PS', 'MS', 'CP'],
  CP: ['GS'],
};

export const estVoisin = ({ classes }: Pick<Exercice, 'classes'>, classe: Classe): boolean =>
  !!classes && VOISINES[classe].some((voisine) => classes.includes(voisine));

/** Range des jeux par classe. Chacun n'apparaît qu'une fois, dans la plus petite de ses classes. */
export const parClasse = <J extends { exercice: Pick<Exercice, 'classes'> }>(jeux: readonly J[]) =>
  CLASSES.map(({ id, nom }) => ({
    id,
    nom,
    jeux: jeux.filter(({ exercice }) => CLASSES.find((c) => convient(exercice, c.id))!.id === id),
  })).filter((groupe) => groupe.jeux.length > 0);

/** En CP, un jeu déjà pratiqué en grande section commence un cran plus haut. */
export const niveauDeDepart = (
  { classes, niveaux }: Pick<Exercice, 'classes' | 'niveaux'>,
  classe: Classe | undefined,
): Niveau => (classe === 'CP' && classes?.includes('GS') && niveaux[1]) || niveaux[0];
