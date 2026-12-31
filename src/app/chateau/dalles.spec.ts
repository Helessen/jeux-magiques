import { COULEURS_DALLES, DALLES, DALLES_MAX } from './dalles';

describe('Les dalles de la cour', () => {
  it.each(DALLES.niveaux)('garde deux tours du motif et la bonne suite : $nom', (niveau) => {
    const options = { niveau, mode: DALLES.modes[0], prenom: '' };
    const suivante = DALLES.creerGenerateur(options, Math.random);
    for (let i = 0; i < 100; i++) {
      const q = suivante();
      const tour = q.motif.length;
      expect(q.perles.length).toBeGreaterThanOrEqual(tour * 2);
      expect(q.perles.length).toBeLessThanOrEqual(DALLES_MAX);
      const toutes = [...q.perles, q.suivante];
      toutes.slice(tour).forEach((perle, n) => expect(perle).toBe(toutes[n]));
      expect(q.choix).toContain(q.suivante);
      expect(new Set(q.choix).size).toBe(new Set(q.motif).size + 1);
      expect(q.choix.every((perle) => COULEURS_DALLES.includes(perle))).toBe(true);
    }
  });
});
