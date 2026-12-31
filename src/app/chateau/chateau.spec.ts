import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { By } from '@angular/platform-browser';
import { MOTS } from '../donnees/mots';
import { Profils } from '../services/profils';
import { Voix } from '../services/voix';
import { Suivi } from '../services/suivi';
import { VueTracer } from '../vues/vue-tracer';
import { Cachot } from './cachot';
import { EcranChateau } from './ecran-chateau';
import { EpreuveChef } from './epreuve-chef';
import { cible } from './gardes';
import { Gardes } from './epreuve-gardes';
import { EpreuveCour } from './epreuve-cour';
import { EpreuveMarches } from './epreuve-marches';
import { EpreuvePassages } from './epreuve-passages';
import { EpreuvePorte } from './epreuve-porte';
import { EpreuvePrincesse } from './epreuve-princesse';
import { SauvegardeChateau } from './histoire';
import { PartieChateau } from './partie-chateau';
import { PERSONNAGE_DE_DEPART } from './personnage';

describe('Jeu du château', () => {
  const gardees = new Map<string, SauvegardeChateau>();

  beforeEach(() => {
    vi.useFakeTimers();
    gardees.clear();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: Voix, useValue: { dire: async () => undefined, arreter: () => undefined } },
        {
          provide: Suivi,
          useValue: {
            lireChateau: async (id: string) => gardees.get(id) ?? null,
            enregistrerChateau: async (id: string, partie: SauvegardeChateau) =>
              void gardees.set(id, partie),
          },
        },
        {
          provide: Profils,
          useValue: { actif: () => ({ id: 'leo', prenom: 'Léo', emoji: '🐱' }) },
        },
      ],
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('va du personnage à la victoire, même après avoir manqué de flèches', async () => {
    const ecran = TestBed.createComponent(EcranChateau);
    const page: HTMLElement = ecran.nativeElement;
    const cliquer = async (selecteur: string, ms = 0) => {
      page.querySelector<HTMLElement>(selecteur)!.click();
      await vi.advanceTimersByTimeAsync(ms);
      ecran.detectChanges();
    };
    ecran.detectChanges();
    const partie = TestBed.inject(PartieChateau);
    await cliquer('.niveau:nth-child(2)');
    expect(partie.difficulte()).toBe(1);
    await cliquer('[aria-label="Tresses"]');
    await cliquer('[aria-label="Lunettes"]');
    expect(partie.personnage()).toMatchObject({ coiffure: 4, lunettes: true });
    await cliquer('.gros-bouton');

    // Jeu 1 : le prénom
    for (const l of 'LÉO') await cliquer(`[aria-label="Lettre ${l}"]`, 1000);
    expect(page.textContent).toContain("Je suis Léo, à l'attaque");
    await cliquer('canvas', 3000);

    // Jeu 2 : les archers
    const lettre = () =>
      page.querySelector('.archer[aria-pressed="true"]')!.getAttribute('aria-label')!.slice(-1);
    const minuscules = () =>
      [...page.querySelectorAll<HTMLButtonElement>('.fleche:enabled')].map((b) =>
        b.textContent.trim(),
      );
    const tirer = (m: string) => cliquer(`[aria-label="Tirer la flèche ${m}"]`, 2000);

    const premiere = lettre();
    for (let i = 0; i < 5; i++)
      await tirer(minuscules().find((m) => m !== premiere.toLowerCase())!);
    expect(page.querySelectorAll('.aide').length).toBe(3);
    expect(page.querySelector('.lecteur')!.textContent).toContain('3 flèches');
    for (let i = 0; i < 3; i++) await tirer(lettre().toLowerCase());
    expect(partie.resultats()['archers'][0]).toEqual({
      notion: `la lettre ${premiere}`,
      erreurs: 5,
      aide: true,
    });
    await cliquer('canvas', 3000);

    // Jeu 3 : la herse
    for (let i = 0; i < 3; i++) {
      const mot = page
        .querySelector('.mot')!
        .getAttribute('aria-label')!
        .replace('Écouter le mot ', '');
      const { syllabes } = MOTS.find((m) => m.mot === mot)!;
      for (let n = 0; n < syllabes!; n++) await cliquer('.belier');
      expect(page.querySelectorAll('.rond.plein').length).toBe(syllabes);
      await cliquer('.valider', 2000);
    }
    expect(page.querySelectorAll('.gagnee').length).toBe(3);
    expect(page.querySelectorAll('.a-venir').length).toBe(6);
    expect(gardees.get('leo')).toMatchObject({ atteinte: 3, difficulte: 1 });
  }, 20_000);

  it("reprend l'histoire gardée, passe par le cachot et va jusqu'au diplôme", async () => {
    gardees.set('leo', {
      personnage: { ...PERSONNAGE_DE_DEPART, tenue: 3 },
      difficulte: 1,
      atteinte: 3,
      resultats: {},
    });
    const ecran = TestBed.createComponent(EcranChateau);
    const page: HTMLElement = ecran.nativeElement;
    const avancer = async (ms: number) => {
      ecran.detectChanges();
      await vi.advanceTimersByTimeAsync(ms);
      ecran.detectChanges();
    };
    const cliquer = async (selecteur: string) => {
      page.querySelector<HTMLElement>(selecteur)!.click();
      await avancer(0);
    };
    const trouver = <T>(type: Type<T>): T =>
      ecran.debugElement.query(By.directive(type)).componentInstance as T;
    await avancer(0);
    const partie = TestBed.inject(PartieChateau);
    expect(partie.personnage().tenue).toBe(3);
    await cliquer('.gros-bouton');

    // Jeu 4 : les dalles. Deux chutes mènent au cachot, puis la question a changé
    const cour = trouver(EpreuveCour).serie;
    const fausseDalle = () =>
      cour
        .question()
        .choix.find(
          (c) => c !== cour.question().suivante && !cour.mauvaisesReponses().includes(c),
        )!;
    const premiere = cour.question();
    cour.repondre(fausseDalle());
    await avancer(6000);
    expect(partie.detour()).toBeNull();
    cour.repondre(fausseDalle());
    expect(cour.repondre(premiere.suivante)).toBeNull();
    await avancer(8000);
    expect(partie.detour()).toBe('cachot');
    expect(cour.repondre(premiere.suivante)).toBeNull();
    const cachot = trouver(Cachot).serie;
    cachot.repondre(cachot.question().total);
    await avancer(6000);
    expect(partie.detour()).toBeNull();
    expect(cour.question()).not.toBe(premiere);
    expect(cour.mauvaisesReponses()).toEqual([]);
    expect(cour.rang()).toBe(0);
    // Pas de détour en boucle : l'aide arrive dès l'erreur suivante
    cour.repondre(fausseDalle());
    await avancer(4000);
    expect(partie.detour()).toBeNull();
    expect(cour.aideEcrite()).not.toBeNull();
    for (let i = 0; i < 3; i++) {
      cour.repondre(cour.question().suivante);
      await avancer(6000);
    }
    expect(partie.resultats()['cour'].map((r) => [r.erreurs, r.aide])).toEqual([
      [3, true],
      [0, false],
      [0, false],
    ]);
    expect(partie.resultats()['cour'][0].notion).toBe(`le motif ${premiere.motif}`);

    // Jeu 5 : la porte. Seulement de l'aide, jamais de détour
    const porte = trouver(EpreuvePorte).serie;
    for (let i = 0; i < 8; i++) {
      porte.repondre('sorti');
      await avancer(0);
    }
    expect(partie.detour()).toBeNull();
    for (let i = 0; i < 3; i++) {
      expect(ecran.debugElement.query(By.directive(VueTracer))).not.toBeNull();
      porte.repondre('fini');
      await avancer(6000);
    }
    expect(partie.resultats()['porte'].map((r) => r.erreurs)).toEqual([8, 0, 0]);

    // Jeu 6 : les marches
    const marches = trouver(EpreuveMarches).serie;
    for (let i = 0; i < 3; i++) {
      marches.repondre(marches.question().manquant);
      await avancer(6000);
    }
    expect(partie.ecran()).toBe('carte');
    await cliquer('.gros-bouton');

    // Jeu 8 : les passages secrets. Des gardes sortent du premier mauvais tableau
    const passages = trouver(EpreuvePassages).serie;
    passages.repondre(passages.question().cartes.find((c) => c !== passages.question().bonne)!);
    await avancer(3000);
    expect(partie.detour()).toBe('gardes');
    const { troupe } = trouver(Gardes);
    const toucher = async (rang: number) => {
      page.querySelector<HTMLElement>(`[aria-label="Garde ${troupe().nombres[rang]}"]`)!.click();
      await avancer(0);
    };
    await toucher(cible(troupe()));
    expect(troupe().assommes.size).toBe(1);
    await toucher([0, 1, 2].find((i) => i !== cible(troupe()) && !troupe().assommes.has(i))!);
    await avancer(2000);
    expect(troupe()).toMatchObject({ erreurs: 1 });
    expect(troupe().assommes.size).toBe(0);
    for (let i = 0; i < 3; i++) await toucher(cible(troupe()));
    await avancer(3000);
    expect(partie.detour()).toBeNull();
    for (let i = 0; i < 3; i++) {
      passages.repondre(passages.question().bonne);
      await avancer(6000);
    }

    // Jeu 9 : le chef. Trois défenses ratées mènent au cachot, sans effacer les coups déjà reçus
    const chef = trouver(EpreuveChef).serie;
    const vies = () => page.querySelector('app-epreuve-chef .lecteur')!.textContent!.trim();
    const jouer = async (juste: boolean) => {
      const { demande } = chef.question();
      const nombre = juste ? demande : demande - 1;
      for (let n = 0; n < nombre; n++) await cliquer('.reserve button');
      await cliquer('.valider');
      await avancer(4000);
    };
    await jouer(true);
    expect(vies()).toBe('Tes vies : 3. Celles du chef : 2.');
    await jouer(false);
    expect(vies()).toBe('Tes vies : 2. Celles du chef : 2.');
    await jouer(false);
    expect(vies()).toBe('Tes vies : 2. Celles du chef : 2.');
    await jouer(false);
    await jouer(true);
    expect(vies()).toBe('Tes vies : 1. Celles du chef : 1.');
    await jouer(false);
    expect(partie.detour()).toBe('cachot');
    const deuxieme = trouver(Cachot).serie;
    deuxieme.repondre(deuxieme.question().total);
    await avancer(6000);
    expect(partie.detour()).toBeNull();
    expect(vies()).toBe('Tes vies : 3. Celles du chef : 1.');
    await jouer(true);

    // Jeu 7 : la princesse
    const princesse = trouver(EpreuvePrincesse).serie;
    for (let i = 0; i < 3; i++) {
      princesse.repondre(10 - princesse.question().remplies);
      await avancer(6000);
    }
    expect(page.querySelector('.diplome')!.textContent).toContain('Léo');
    expect(gardees.get('leo')!.atteinte).toBe(9);
    expect(Object.keys(gardees.get('leo')!.resultats)).toContain('cachot');
  }, 20_000);
});
