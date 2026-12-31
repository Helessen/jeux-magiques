import { TestBed } from '@angular/core/testing';
import { Voix } from './voix';

const voix = (name: string, lang: string, localService: boolean) => ({ name, lang, localService });

describe("Voix de l'ordinateur", () => {
  const origine = (...liste: ReturnType<typeof voix>[]) => {
    vi.stubGlobal('speechSynthesis', { getVoices: () => liste, addEventListener: () => undefined });
    return TestBed.inject(Voix).origineSynthese();
  };
  afterEach(() => vi.unstubAllGlobals());

  it("préfère une voix française de l'appareil, pour ne pas envoyer les prénoms en ligne", () => {
    expect(origine(voix('Service', 'fr-FR', false), voix('Installée', 'fr-CA', true))).toBe(
      'appareil',
    );
  });

  it("dit quand la seule voix française est en ligne, ou qu'il n'y en a pas", () => {
    expect(origine(voix('Service', 'fr-FR', false), voix('English', 'en-US', true))).toBe(
      'en-ligne',
    );
    TestBed.resetTestingModule();
    expect(origine(voix('English', 'en-US', true))).toBe('inconnue');
  });
});
