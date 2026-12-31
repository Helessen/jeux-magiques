import { apresLeCoup, COMBAT, VIES_DE_DEPART } from './combat';

describe('Le combat contre le chef', () => {
  it.each([0, 1, 2])('alterne attaque et défense, avec assez d’armes (niveau %i)', (n) => {
    const niveau = COMBAT.niveaux[n];
    const mode = COMBAT.modes[0];
    const suivante = COMBAT.creerGenerateur({ niveau, mode, prenom: '' }, Math.random);
    const questions = Array.from({ length: 5 }, suivante);
    expect(questions.map((q) => q.attaque)).toEqual([true, false, true, false, true]);
    for (const q of questions) {
      expect(q.demande).toBeGreaterThanOrEqual(niveau.min);
      expect(q.demande).toBeLessThanOrEqual(niveau.max);
      expect(q.stock).toBeGreaterThan(q.demande);
    }
  });

  it('n’accepte que le nombre exact', () => {
    const question = { attaque: true, demande: 4, stock: 9 };
    expect(COMBAT.corriger(question, 4).juste).toBe(true);
    expect(COMBAT.corriger(question, 5).juste).toBe(false);
  });

  it('ne retire une vie que pour une attaque réussie ou une défense ratée', () => {
    const apres = (attaque: boolean, juste: boolean) => apresLeCoup(VIES_DE_DEPART, attaque, juste);
    expect(apres(true, true)).toEqual({ heros: 3, chef: 2 });
    expect(apres(true, false)).toEqual(VIES_DE_DEPART);
    expect(apres(false, true)).toEqual(VIES_DE_DEPART);
    expect(apres(false, false)).toEqual({ heros: 2, chef: 3 });
  });
});
