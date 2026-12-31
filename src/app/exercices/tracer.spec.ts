import { ALPHABET } from '../donnees/lettres';
import { Point, TRACES, Trait } from '../donnees/traces';
import { avancer, peutCommencer } from './tracer';

/** Promène le crayon et s'arrête dès qu'il sort. */
const dessiner = (trait: Trait, crayon: Point[], tolerance = 10) => {
  let etat = { atteints: 0, sorti: false };
  for (const point of crayon) {
    etat = avancer(trait, etat.atteints, point, tolerance);
    if (etat.sorti) break;
  }
  return { fini: etat.atteints === trait.length, sorti: etat.sorti };
};

describe('Dessiner les lettres', () => {
  it.each(ALPHABET)('la lettre %s a un modèle que l’on peut suivre', (lettre) => {
    for (const trait of TRACES[lettre]) {
      expect(trait.every(({ x, y }) => x >= 5 && x <= 95 && y >= 5 && y <= 95)).toBe(true);
      // Un tracé un peu tremblant
      const tremblant = trait.map(({ x, y }, i) => ({ x: x + (i % 2) * 4, y: y - (i % 3) * 2 }));
      expect(dessiner(trait, tremblant)).toEqual({ fini: true, sorti: false });
    }
  });

  it('refuse un trait commencé par la fin', () => {
    const [barre] = TRACES['I'];
    expect(peutCommencer(barre, 0, barre[0], 10)).toBe(true);
    expect(peutCommencer(barre, 0, barre.at(-1)!, 10)).toBe(false);
    expect(dessiner(barre, [...barre].reverse()).fini).toBe(false);
  });

  it('repère un crayon qui quitte le chemin', () => {
    const [barre] = TRACES['I'];
    const crayon = barre.map(({ x, y }) => ({ x: x + y / 2, y }));
    expect(dessiner(barre, crayon)).toEqual({ fini: false, sorti: true });
  });

  it("ne se contente pas du début et de la fin d'une boucle", () => {
    const [rond] = TRACES['O'];
    expect(dessiner(rond, [rond[0], rond.at(-1)!]).fini).toBe(false);
  });
});
