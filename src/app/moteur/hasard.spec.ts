import { creerPioche, melanger, nombresProches } from './hasard';

describe('melanger', () => {
  it('garde les mêmes éléments sans modifier la liste reçue', () => {
    const liste = [1, 2, 3, 4, 5];
    const resultat = melanger(liste, () => 0);
    expect(resultat).not.toEqual([1, 2, 3, 4, 5]);
    expect([...resultat].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(liste).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('creerPioche', () => {
  it('tire chaque élément une fois avant de recommencer', () => {
    const piocher = creerPioche(['a', 'b', 'c'], Math.random);
    for (let tour = 0; tour < 3; tour++) {
      expect([piocher(), piocher(), piocher()].sort()).toEqual(['a', 'b', 'c']);
    }
  });

  it('refuse une liste vide', () => {
    expect(() => creerPioche([], Math.random)).toThrow();
  });
});

describe('nombresProches', () => {
  it('propose le bon nombre et ses voisins les plus proches', () => {
    expect(nombresProches(5, 3, 1, 10, Math.random).sort()).toEqual([4, 5, 6]);
  });

  it('ne sort pas des limites', () => {
    expect(nombresProches(1, 4, 1, 10, Math.random).sort()).toEqual([1, 2, 3, 4]);
  });
});
