import { MODE_UNIQUE } from '../moteur/exercice';
import { COMBIEN } from './combien';

const TIRAGES = 200;

describe('Combien j’en vois ?', () => {
  it.each(COMBIEN.niveaux)('produit des questions valides : $nom', (niveau) => {
    const suivante = COMBIEN.creerGenerateur({ niveau, mode: MODE_UNIQUE }, Math.random);
    for (let i = 0; i < TIRAGES; i++) {
      const { total, des, choix } = suivante();
      expect(total).toBeGreaterThanOrEqual(niveau.min);
      expect(total).toBeLessThanOrEqual(niveau.max);
      expect(des).toHaveLength(niveau.deuxDes ? 2 : 1);
      expect(des.reduce((a, b) => a + b)).toBe(total);
      expect(des.every((points) => points >= 1 && points <= 6)).toBe(true);
      expect(choix).toContain(total);
      expect(new Set(choix).size).toBe(4);
      expect(Math.max(...choix)).toBeLessThanOrEqual(10);
    }
  });

  it('corrige la réponse', () => {
    const question = { total: 7, des: [5, 2], choix: [6, 7, 8, 9] };
    expect(COMBIEN.corriger(question, 6).juste).toBe(false);
    const bonne = COMBIEN.corriger(question, 7);
    expect(bonne.juste).toBe(true);
    expect(bonne.paroles.map((p) => p.texte).join(' ')).toBe('cinq et deux ça fait sept');
  });
});
