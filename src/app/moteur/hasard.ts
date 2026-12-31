/**
 * Source de hasard : renvoie un nombre entre 0 inclus et 1 exclu, comme Math.random.
 * Elle est toujours passée en paramètre, pour que les tests puissent fournir un hasard prévisible.
 */
export type Hasard = () => number;

export const entierAuHasard = (min: number, max: number, hasard: Hasard): number =>
  min + Math.floor(hasard() * (max - min + 1));

export const elementAuHasard = <T>(liste: readonly T[], hasard: Hasard): T =>
  liste[Math.floor(hasard() * liste.length)];

/** Renvoie une copie mélangée (algorithme de Fisher-Yates), sans toucher à la liste reçue. */
export const melanger = <T>(liste: readonly T[], hasard: Hasard): T[] => {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
};

/** Tire sans répétition, et remélange quand tout a été tiré. */
export const creerPioche = <T>(liste: readonly T[], hasard: Hasard): (() => T) => {
  if (liste.length === 0) throw new Error('Impossible de piocher dans une liste vide');
  let sac: T[] = [];
  return () => {
    if (sac.length === 0) sac = melanger(liste, hasard);
    return sac.pop()!;
  };
};

/** Tous les entiers de min à max inclus. */
export const intervalle = (min: number, max: number): number[] =>
  Array.from({ length: max - min + 1 }, (_, i) => min + i);

/** Le nombre n et ses plus proches voisins entre min et max, dans le désordre. */
export const nombresProches = (
  n: number,
  combien: number,
  min: number,
  max: number,
  hasard: Hasard,
): number[] => {
  const autres = melanger(
    intervalle(min, max).filter((k) => k !== n),
    hasard,
  ).sort((a, b) => Math.abs(a - n) - Math.abs(b - n));
  return melanger([n, ...autres.slice(0, combien - 1)], hasard);
};
