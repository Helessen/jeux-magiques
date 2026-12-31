import { encoderWav, rogner } from './son';

const FREQUENCE = 1000;

/** Une suite de morceaux : [durée en secondes, volume]. */
const son = (...morceaux: [duree: number, volume: number][]) =>
  new Float32Array(
    morceaux.flatMap(([duree, volume]) =>
      Array.from({ length: duree * FREQUENCE }, (_, i) => (i % 2 ? volume : -volume)),
    ),
  );

describe('rogner', () => {
  it('retire les silences autour de la voix, avec une petite marge', () => {
    const resultat = rogner(son([1, 0.001], [0.5, 0.4], [2, 0.001]), FREQUENCE)!;
    expect(resultat.length / FREQUENCE).toBeCloseTo(0.08 + 0.5 + 0.15, 2);
  });

  it('garde les pauses au milieu de la phrase', () => {
    const resultat = rogner(son([0.3, 0.4], [0.5, 0], [0.3, 0.4]), FREQUENCE)!;
    expect(resultat.length / FREQUENCE).toBeCloseTo(1.1, 2);
  });

  it('ignore le clic de la souris', () => {
    const resultat = rogner(son([0.3, 0.4], [1, 0], [0.02, 0.4], [0.1, 0]), FREQUENCE)!;
    expect(resultat.length / FREQUENCE).toBeCloseTo(0.3 + 0.15, 2);
  });

  it("renvoie null si l'on n'entend personne", () => {
    expect(rogner(son([1, 0.002]), FREQUENCE)).toBeNull();
    expect(rogner(son(), FREQUENCE)).toBeNull();
  });
});

it('encoderWav écrit un en-tête et des sons sur 16 bits', () => {
  const vue = new DataView(encoderWav(new Float32Array([0, 1, -2]), FREQUENCE));
  expect(vue.byteLength).toBe(44 + 6);
  expect(vue.getUint32(24, true)).toBe(FREQUENCE);
  expect([44, 46, 48].map((i) => vue.getInt16(i, true))).toEqual([0, 32767, -32767]);
});
