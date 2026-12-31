import { entierAuHasard, Hasard, melanger } from '../moteur/hasard';
import { Difficulte } from './histoire';

/** Les règles du détour des gardes : les toucher du plus petit nombre au plus grand. */
export const NB_GARDES = 3;
export const ERREURS_AVANT_AIDE = 2;
const PLUS_GRAND = [6, 10, 10] as const;

export interface Troupe {
  nombres: readonly number[];
  /** Les places des gardes déjà assommés. */
  assommes: ReadonlySet<number>;
  erreurs: number;
}

const estRange = (nombres: readonly number[]) =>
  nombres.every((n, i) => i === 0 || n > nombres[i - 1]);

export const creerTroupe = (
  difficulte: Difficulte,
  erreurs = 0,
  hasard: Hasard = Math.random,
): Troupe => {
  const tires = new Set<number>();
  while (tires.size < NB_GARDES) tires.add(entierAuHasard(1, PLUS_GRAND[difficulte], hasard));
  const nombres = melanger([...tires], hasard);
  // Déjà rangés, il suffirait de les toucher de gauche à droite
  return {
    nombres: estRange(nombres) ? nombres.reverse() : nombres,
    assommes: new Set(),
    erreurs,
  };
};

/** La place du plus petit nombre encore debout, ou -1. */
export const cible = ({ nombres, assommes }: Troupe): number =>
  nombres.reduce(
    (choisi, nombre, i) =>
      assommes.has(i) || (choisi >= 0 && nombres[choisi] < nombre) ? choisi : i,
    -1,
  );

export const assommer = (troupe: Troupe, rang: number): Troupe => ({
  ...troupe,
  assommes: new Set([...troupe.assommes, rang]),
});

export const estBattue = ({ assommes }: Troupe): boolean => assommes.size === NB_GARDES;
export const queDesChiffres = ({ nombres }: Troupe): boolean => nombres.every((n) => n < 10);
