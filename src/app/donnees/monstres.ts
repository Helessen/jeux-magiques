/** Un petit monstre que l'on ne reconnaît qu'en regardant chaque détail. */
export interface Monstre {
  couleur: string;
  yeux: 1 | 2 | 3;
  bouche: 'sourire' | 'rond' | 'dents';
  tete: 'antennes' | 'cornes' | 'cheveux';
}

export type Detail = keyof Monstre;

export const DETAILS: { [D in Detail]: readonly Monstre[D][] } = {
  couleur: ['#ff8787', '#ffd43b', '#69db7c', '#74c0fc'],
  yeux: [1, 2, 3],
  bouche: ['sourire', 'rond', 'dents'],
  tete: ['antennes', 'cornes', 'cheveux'],
};
