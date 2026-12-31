import { TestBed } from '@angular/core/testing';
import { motPrenom } from '../exercices/prenom';
import { Enregistrements } from './enregistrements';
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

describe("Le prénom de l'enfant", () => {
  const demandes: string[] = [];
  const paroles = [{ cle: 'bravo-1', texte: 'Bravo !' }, motPrenom('Zélie').parole];

  beforeEach(() => {
    demandes.length = 0;
    vi.stubGlobal('fetch', (adresse: string) => {
      demandes.push(adresse);
      return Promise.resolve(new Response(null, { status: 404 }));
    });
    vi.stubGlobal(
      'Audio',
      class {
        onerror?: () => void;
        constructor(adresse: string) {
          demandes.push(adresse);
        }
        play(): Promise<void> {
          this.onerror?.();
          return Promise.resolve();
        }
        pause(): void {}
      },
    );
    const vide = { lire: async () => undefined, lireCles: async () => [] };
    TestBed.configureTestingModule({ providers: [{ provide: Enregistrements, useValue: vide }] });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("n'est pas demandé au site quand un jeu le dit", async () => {
    await TestBed.inject(Voix).dire(paroles);
    expect(demandes).toEqual(['sons/bravo-1.mp3']);
  });

  it("n'est pas demandé au site quand le parent ouvre la liste des phrases", async () => {
    await TestBed.inject(Voix).chercherEnregistrements(paroles.map((p) => p.cle));
    expect(demandes).toEqual(['sons/bravo-1.mp3']);
  });

  it('laisse les mots de la famille en fichier', async () => {
    await TestBed.inject(Voix).chercherEnregistrements(['ecrit-papa']);
    expect(demandes).toEqual(['sons/ecrit-papa.mp3']);
  });
});
