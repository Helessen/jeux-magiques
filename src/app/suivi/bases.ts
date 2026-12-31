import { BASES } from '../donnees/bases';
import { Classe, CLASSES } from '../moteur/classe';
import { BilanDomaine, JeuSuivi } from './points';

export interface Revision {
  /** Le jeu qui reste difficile malgré l'entraînement. */
  jeu: string;
  /** Le jeu d'une classe précédente qui en entraîne les bases. */
  base: string;
}

/** Vrai si ce jeu est déjà proposé dans une classe plus petite. */
const estDAvant = ({ classes }: JeuSuivi, rang: number): boolean =>
  !!classes && CLASSES.slice(0, rang).some((c) => classes.includes(c.id));

/**
 * Quand un jeu reste difficile après plusieurs jours d'entraînement, il manque peut-être une base de
 * l'année précédente. Une base où l'enfant est déjà à l'aise n'est pas proposée.
 */
export const basesARevoir = (
  bilans: readonly BilanDomaine[],
  jeux: readonly JeuSuivi[],
  classe: Classe | undefined,
): Revision[] => {
  const connus = bilans.flatMap((b) => b.jeux);
  const trouver = (id: string) => jeux.find((jeu) => jeu.id === id);
  return connus
    .filter((bilan) => bilan.persiste)
    .flatMap(({ id }) => {
      // Sans classe précisée, on part de la plus petite classe du jeu lui-même
      const depart = classe ? [classe] : (trouver(id)?.classes ?? []);
      const rang = CLASSES.findIndex((c) => depart.includes(c.id));
      const base = (BASES[id] ?? []).find((autre) => {
        const jeu = trouver(autre);
        const aLAise = connus.some((c) => c.id === autre && c.etat === 'a-l-aise');
        return !!jeu && !aLAise && estDAvant(jeu, rang);
      });
      return base ? [{ jeu: id, base }] : [];
    });
};
