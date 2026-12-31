import { assommer, cible, creerTroupe, estBattue, Troupe } from './gardes';

describe('Les gardes', () => {
  it.each([
    [0, 6],
    [1, 10],
    [2, 10],
  ] as const)('portent trois nombres différents, pas déjà rangés (difficulté %i)', (d, max) => {
    for (let i = 0; i < 200; i++) {
      const { nombres } = creerTroupe(d);
      expect(new Set(nombres).size).toBe(3);
      expect(Math.min(...nombres)).toBeGreaterThanOrEqual(1);
      expect(Math.max(...nombres)).toBeLessThanOrEqual(max);
      expect([...nombres].sort((a, b) => a - b)).not.toEqual(nombres);
    }
  });

  it('tombent du plus petit au plus grand', () => {
    let troupe: Troupe = { nombres: [7, 2, 5], assommes: new Set(), erreurs: 0 };
    for (const rang of [1, 2, 0]) {
      expect(cible(troupe)).toBe(rang);
      expect(estBattue(troupe)).toBe(false);
      troupe = assommer(troupe, rang);
    }
    expect(estBattue(troupe)).toBe(true);
    expect(cible(troupe)).toBe(-1);
  });
});
