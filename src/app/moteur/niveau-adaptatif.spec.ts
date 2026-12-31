import { NiveauAdaptatif } from './niveau-adaptatif';

/** Joue une suite de questions : « o » pour réussie, « x » pour ratée. */
const jouer = (depart: number, suite: string, reussitesPourMonter?: number) => {
  const adaptatif = new NiveauAdaptatif(depart, 3, reussitesPourMonter);
  for (const question of suite) adaptatif.noter(question === 'o');
  return adaptatif.niveau;
};

describe('NiveauAdaptatif', () => {
  it.each([
    [0, 'oo', 0],
    [0, 'ooo', 1],
    [0, 'ooooo', 1],
    [0, 'oooooo', 2],
    [0, 'ooxoo', 0],
    [2, 'x', 2],
    [2, 'xx', 1],
    [2, 'xox', 2],
    [0, 'xxxx', 0],
    [2, 'ooo', 2],
  ])('depuis le niveau %i, « %s » mène au niveau %i', (depart, suite, arrivee) => {
    expect(jouer(depart, suite)).toBe(arrivee);
  });

  it('attend plus de réussites quand le jeu le demande', () => {
    expect(jouer(0, 'oooo', 5)).toBe(0);
    expect(jouer(0, 'ooooo', 5)).toBe(1);
  });
});
