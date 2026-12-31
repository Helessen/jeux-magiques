import { bloquerPincement } from './pincement';

describe('bloquerPincement', () => {
  beforeAll(() => bloquerPincement());

  /** Renvoie true si le navigateur peut réagir. */
  const tournerMolette = (ctrlKey: boolean, deltaY = -10): boolean =>
    dispatchEvent(new WheelEvent('wheel', { ctrlKey, deltaY, cancelable: true }));

  it('bloque deux doigts écartés sur le pavé tactile', () => {
    expect(tournerMolette(true)).toBe(false);
  });

  it('laisse rapprocher les doigts, pour une page déjà agrandie', () => {
    expect(tournerMolette(true, 10)).toBe(true);
  });

  it('laisse la page défiler', () => {
    expect(tournerMolette(false)).toBe(true);
  });

  it('garde le zoom du navigateur avec la touche Ctrl', () => {
    dispatchEvent(new KeyboardEvent('keydown', { key: 'Control', ctrlKey: true }));
    expect(tournerMolette(true)).toBe(true);
    dispatchEvent(new KeyboardEvent('keyup', { key: 'Control', ctrlKey: false }));
    expect(tournerMolette(true)).toBe(false);
  });
});
