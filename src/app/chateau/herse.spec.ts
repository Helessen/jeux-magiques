import {
  Assaut,
  creerAssaut,
  effacer,
  estOuverte,
  frapper,
  resultatsHerse,
  valider,
} from './herse';

const donner = (a: Assaut, coups: number): Assaut => {
  for (let i = 0; i < coups; i++) a = frapper(a);
  return valider(a);
};

describe('La herse', () => {
  it('choisit trois mots différents, pas tous de la même longueur', () => {
    for (let i = 0; i < 300; i++) {
      for (const [difficulte, max] of [
        [0, 2],
        [1, 3],
        [2, 4],
      ] as const) {
        const { essais } = creerAssaut(difficulte);
        expect(new Set(essais.map((e) => e.mot.mot)).size).toBe(3);
        expect(new Set(essais.map((e) => e.syllabes)).size).toBeGreaterThan(1);
        expect(Math.max(...essais.map((e) => e.syllabes))).toBeLessThanOrEqual(max);
      }
    }
  });

  it("garde le même mot après une erreur, et note l'aide après deux", () => {
    let a = creerAssaut(1);
    const premier = a.essais[0].syllabes;
    a = donner(donner(a, premier + 1), premier + 1);
    expect(a).toMatchObject({ rang: 0, coups: 0 });
    for (const { syllabes } of a.essais) a = donner(a, syllabes);
    expect(estOuverte(a)).toBe(true);
    expect(resultatsHerse(a).map((r) => [r.erreurs, r.aide])).toEqual([
      [2, true],
      [0, false],
      [0, false],
    ]);
  });

  it('efface les coups sans compter une erreur', () => {
    const a = effacer(frapper(frapper(creerAssaut(1))));
    expect(a.coups).toBe(0);
    expect(a.essais[0].erreurs).toBe(0);
  });
});
