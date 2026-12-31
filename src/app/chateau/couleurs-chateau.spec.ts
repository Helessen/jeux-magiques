import { emblemeEnnemi, seRessemblent, tenueEnnemie } from './couleurs-chateau';
import { PERSONNAGE_DE_DEPART, TENUES } from './personnage';

describe('Les couleurs du château', () => {
  it("ne ressemblent jamais au tabard ni au bouclier de l'enfant", () => {
    TENUES.forEach((t, tenue) =>
      TENUES.forEach((b, bouclier) => {
        const rang = tenueEnnemie({ ...PERSONNAGE_DE_DEPART, tenue, bouclier });
        expect(rang, `${t.nom} et ${b.nom}`).toBeGreaterThanOrEqual(0);
        expect(seRessemblent(TENUES[rang].nom, t.nom)).toBe(false);
        expect(seRessemblent(TENUES[rang].nom, b.nom)).toBe(false);
      }),
    );
  });

  it("n'ont jamais l'emblème de l'enfant", () => {
    for (let embleme = 0; embleme < 6; embleme++) {
      expect(emblemeEnnemi({ ...PERSONNAGE_DE_DEPART, embleme }, 2)).not.toBe(embleme);
    }
  });
});
