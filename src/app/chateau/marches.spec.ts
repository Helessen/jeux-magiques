import { BOITE_10 } from '../exercices/boite10';
import { COMBAT } from './combat';
import { creerTroupe } from './gardes';
import { MARCHES } from './marches';

describe('Les nombres du château', () => {
  it.each([0, 1, 2] as const)("ne dépassent jamais 10 dans l'escalier (difficulté %i)", (n) => {
    const options = { niveau: MARCHES.niveaux[n], mode: MARCHES.modes[0], prenom: '' };
    const suivante = MARCHES.creerGenerateur(options, Math.random);
    for (let i = 0; i < 200; i++) {
      const { suite, manquant, choix } = suivante();
      expect(Math.max(...suite, ...choix)).toBeLessThanOrEqual(10);
      expect(manquant).not.toBe(suite[0]);
      expect(new Set(choix).size).toBe(4);
      if (n < 2) expect(suite[0]).toBe(1);
    }
  });

  it.each([0, 1, 2] as const)('ni chez les gardes, le chef et la princesse (%i)', (n) => {
    const combat = COMBAT.creerGenerateur(
      { niveau: COMBAT.niveaux[n], mode: COMBAT.modes[0], prenom: '' },
      Math.random,
    );
    for (let i = 0; i < 200; i++) {
      expect(Math.max(...creerTroupe(n).nombres)).toBeLessThanOrEqual(10);
      expect(combat().stock).toBeLessThanOrEqual(10);
    }
    expect(BOITE_10.niveaux[n].taille).toBeLessThanOrEqual(10);
  });
});
