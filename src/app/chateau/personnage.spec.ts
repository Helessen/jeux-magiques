import {
  CHEVEUX,
  COIFFURES,
  dessinerPersonnage,
  EMBLEMES,
  PEAUX,
  PERSONNAGE_DE_DEPART,
  TENUES,
  YEUX,
} from './personnage';

describe('Personnage', () => {
  it('dessine chaque possibilité, et chacune change le dessin', () => {
    const listes = {
      peau: PEAUX,
      coiffure: COIFFURES,
      cheveux: CHEVEUX,
      yeux: YEUX,
      tenue: TENUES,
      embleme: EMBLEMES,
      bouclier: TENUES,
    };
    for (const [partie, liste] of Object.entries(listes)) {
      const dessins = liste.map((_, i) =>
        dessinerPersonnage({ ...PERSONNAGE_DE_DEPART, [partie]: i }, 'garde').pixels.join(),
      );
      expect(new Set(dessins).size).toBe(liste.length);
    }
  });
});
