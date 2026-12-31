import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { SauvegardeChateau } from './chateau/histoire';
import { PERSONNAGE_DE_DEPART } from './chateau/personnage';
import { JEUX } from './catalogue';
import { MOTS } from './donnees/mots';
import { Echeances } from './services/echeances';
import { Micro } from './services/micro';
import { Profils } from './services/profils';
import { Suivi } from './services/suivi';
import { Voix } from './services/voix';
import { niemeAutocollant } from './suivi/album';
import { Groupe } from './suivi/groupe';
import { Note } from './suivi/note';
import { Planning, PLANNING_VIDE } from './suivi/planning';
import { Profil } from './suivi/profil';
import { Ajouts } from './suivi/sauvegarde';
import { Seance } from './suivi/seance';
import { Reperes, REPERES_DE_BASE } from './suivi/seuils';

const LEO: Profil = { id: 'leo', prenom: 'Léo', emoji: '🐱' };
const ZOE: Profil = { id: 'zoe', prenom: 'Zoé', emoji: '🐶' };

/** Garde tout en mémoire, sans IndexedDB. */
class FauxSuivi {
  readonly seances = new Map<number, Seance>();
  readonly plannings = new Map<string, Planning>();
  readonly profils = new Map<string, Profil>([[LEO.id, LEO]]);
  enregistrer = async (seance: Seance) => void this.seances.set(seance.debut, seance);
  lireSeances = async (profil?: string) =>
    [...this.seances.values()].filter((s) => !profil || s.profil === profil);
  lirePlanning = async (profil: string) => this.plannings.get(profil) ?? PLANNING_VIDE;
  enregistrerPlanning = async (profil: string, planning: Planning) =>
    void this.plannings.set(profil, planning);
  readonly chateaux = new Map<string, SauvegardeChateau>();
  lireChateaux = async () => this.chateaux;
  lireChateau = async (profil: string) => this.chateaux.get(profil) ?? null;
  enregistrerChateau = async (profil: string, partie: SauvegardeChateau) =>
    void this.chateaux.set(profil, partie);
  readonly groupes = new Map<string, Groupe>();
  lireGroupes = async () => [...this.groupes.values()];
  ajouterGroupe = async (groupe: Groupe) => {
    if (this.groupes.size === 0) {
      for (const p of this.profils.values()) this.profils.set(p.id, { ...p, groupe: groupe.id });
    }
    this.groupes.set(groupe.id, groupe);
  };
  modifierGroupe = async (groupe: Groupe) => void this.groupes.set(groupe.id, groupe);
  supprimerGroupe = async (id: string) => void this.groupes.delete(id);
  effacerGroupe = async (id: string) => {
    this.groupes.delete(id);
    for (const p of [...this.profils.values()]) if (p.groupe === id) this.profils.delete(p.id);
  };
  readonly notes = new Map<string, Note>();
  lireNotes = async (profil?: string) =>
    [...this.notes.values()].filter((n) => !profil || n.profil === profil);
  enregistrerNote = async (note: Note) => void this.notes.set(note.id, note);
  supprimerNote = async (id: string) => void this.notes.delete(id);
  reperes = REPERES_DE_BASE;
  annonceLue: string | null = null;
  lireAnnonceLue = async () => this.annonceLue;
  enregistrerAnnonceLue = async (id: string) => void (this.annonceLue = id);
  lireReperes = async () => this.reperes;
  enregistrerReperes = async (reperes: Reperes) => void (this.reperes = reperes);
  importer = async ({ groupes, profils, plannings, chateaux, seances, notes }: Ajouts) => {
    for (const [id, c] of chateaux) this.chateaux.set(id, c);
    for (const n of notes) this.notes.set(n.id, n);
    for (const g of groupes) this.groupes.set(g.id, g);
    for (const p of profils) this.profils.set(p.id, p);
    for (const [id, p] of plannings) this.plannings.set(id, p);
    for (const s of seances) this.seances.set(s.debut, s);
  };
  lireProfils = async () => [...this.profils.values()];
  ajouterProfil = async (profil: Profil) => void this.profils.set(profil.id, profil);
  modifierProfil = this.ajouterProfil;
  supprimerProfil = async (id: string) => void this.profils.delete(id);
}

/** Les écrans avec le vrai moteur ; seuls la voix et le stockage sont remplacés. */
describe('Écrans', () => {
  let harnais: RouterTestingHarness;
  let page: HTMLElement;
  let suivi: FauxSuivi;

  const boutons = () => [...page.querySelectorAll('button')];
  const bouton = (texte: string) => boutons().find((b) => b.textContent.includes(texte))!;
  const cliquer = (element: HTMLElement) => {
    element.click();
    harnais.detectChanges();
  };
  const avancer = async (ms: number) => {
    await vi.advanceTimersByTimeAsync(ms);
    harnais.detectChanges();
  };
  const ouvrir = async (adresse: string) => {
    await harnais.navigateByUrl(adresse);
    page = harnais.fixture.nativeElement;
  };

  beforeEach(async () => {
    vi.useFakeTimers();
    sessionStorage.clear();
    localStorage.clear();
    suivi = new FauxSuivi();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        { provide: Suivi, useValue: suivi },
        {
          provide: Voix,
          useValue: {
            dire: () => Promise.resolve(),
            arreter: () => undefined,
            origineSynthese: signal('en-ligne'),
            chercherEnregistrements: async () => new Map([['bravo-1', 'fichier']]),
            enregistrer: async () => undefined,
            effacer: async () => undefined,
          },
        },
      ],
    });
    harnais = await RouterTestingHarness.create();
  });

  afterEach(() => vi.useRealTimers());

  it('affiche tous les jeux au menu, rangés de la petite section au CP', async () => {
    await ouvrir('/');
    const liens = [...page.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(liens.splice(0, 2)).toEqual(['/parent', '/album']);
    expect(liens).not.toContain('/chateau');
    expect([...liens].sort()).toEqual(JEUX.map((jeu) => `/jeu/${jeu.exercice.id}`).sort());
    const titres = [...page.querySelectorAll('.classe .court')].map((t) => t.textContent);
    expect(titres).toEqual(['PS', 'MS', 'GS', 'CP']);
    expect(liens[0]).toBe('/jeu/couleurs');
    expect(liens.at(-1)).toBe('/jeu/dizaines');
  });

  it("n'ouvre le château que si l'adulte l'a activé", async () => {
    await ouvrir('/chateau');
    expect(TestBed.inject(Router).url).toBe('/');
    expect(page.querySelector('app-case-chateau')).toBeNull();
    await TestBed.inject(Profils).modifier({ ...LEO, chateau: true });
    await ouvrir('/chateau');
    expect(TestBed.inject(Router).url).toBe('/chateau');
    await ouvrir('/');
    expect(page.querySelector('app-case-chateau')).not.toBeNull();
  });

  it.each(JEUX.map((jeu) => jeu.exercice))('ouvre le jeu « $titre »', async (exercice) => {
    await ouvrir(`/jeu/${exercice.id}`);
    await avancer(0);
    expect(page.querySelector('.consigne')?.textContent).toContain('🔊');
    expect(page.querySelector('.scene > * > *')).not.toBeNull();
  });

  it('applique le mode choisi', async () => {
    await ouvrir('/jeu/imagier');
    await avancer(0);
    cliquer(bouton('⚙'));
    cliquer(page.querySelectorAll<HTMLElement>('input[name=mode]')[1]);
    cliquer(bouton('Jouer'));
    expect(page.textContent).toContain("Trouve l'intrus !");
  });

  it('écrit le prénom lettre par lettre, et garde une lettre refusée disponible', async () => {
    await ouvrir('/jeu/prenom');
    await avancer(0);
    const lettres = () => [...page.querySelectorAll<HTMLButtonElement>('.carte:not(:disabled)')];
    const mauvaise = lettres().find((l) => l.textContent.trim() !== 'L')!;
    cliquer(mauvaise);
    expect(mauvaise.disabled).toBe(false);
    for (const lettre of 'LÉO') {
      cliquer(lettres().find((l) => l.textContent.trim() === lettre)!);
    }
    expect(page.querySelector('.cases.bon')).not.toBeNull();
  });

  it('laisse retirer un article du panier', async () => {
    await ouvrir('/jeu/marchand');
    await avancer(0);
    const articles = (zone: string) => page.querySelectorAll<HTMLElement>(`.${zone} .article`);
    const stock = articles('etalage').length;
    cliquer(articles('etalage')[0]);
    cliquer(articles('etalage')[0]);
    cliquer(articles('panier')[0]);
    expect(articles('panier')).toHaveLength(1);
    expect(articles('etalage')).toHaveLength(stock - 1);
  });

  it('prévient quand le jeu demandé est inconnu', async () => {
    await ouvrir('/jeu/inconnu');
    expect(page.textContent).toContain("Ce jeu n'existe pas");
  });

  it('laisse les dés affichés, et grise une mauvaise réponse', async () => {
    await ouvrir('/jeu/combien');
    await avancer(0);
    const points = page.querySelectorAll('.point').length;
    const cartes = [...page.querySelectorAll<HTMLButtonElement>('.carte')];
    expect(cartes).toHaveLength(4);

    const mauvaise = cartes.find((c) => Number(c.textContent) !== points)!;
    cliquer(mauvaise);
    expect(mauvaise.disabled).toBe(true);
    await avancer(10_000);
    expect(page.querySelectorAll('.point')).toHaveLength(points);
  });

  it("joue une partie entière de syllabes jusqu'au bilan", async () => {
    await ouvrir('/jeu/syllabes');
    await avancer(0);
    for (let question = 0; question < 10; question++) {
      const emoji = page.querySelector('.image')!.textContent;
      const { syllabes } = MOTS.find((m) => m.emoji === emoji)!;
      for (let coup = 0; coup < syllabes!; coup++) {
        cliquer(page.querySelector<HTMLElement>('.tambour')!);
      }
      cliquer(bouton("C'est fini"));
      await avancer(2000);
    }
    expect(page.textContent).toContain('Super champion ! 10 / 10');
    const [seance] = suivi.seances.values();
    expect(suivi.seances.size).toBe(1);
    expect(seance).toMatchObject({ exercice: 'syllabes', mode: null, nbQuestions: 10 });
    expect(seance.resultats).toHaveLength(10);
  });

  it('donne un autocollant par jeu et par jour, et le garde dans l’album', async () => {
    vi.setSystemTime(new Date(2027, 0, 4, 10));
    await ouvrir('/jeu/prenom');
    await avancer(0);
    const finirLaPartie = async () => {
      for (let question = 0; question < 3; question++) {
        for (const lettre of 'LÉO') cliquer(bouton(lettre));
        await avancer(2000);
      }
    };
    await finirLaPartie();
    const gagne = page.querySelector('.recompense .autocollant')!.textContent;
    expect(gagne).toBe(niemeAutocollant(1));
    // Le jeu propose aussi son autre façon de jouer
    expect(bouton('La famille')).toBeDefined();
    cliquer(bouton('Rejouer'));
    await finirLaPartie();
    expect(page.querySelector('.recompense')?.textContent).toContain('déjà');

    // Dans le menu, l'autocollant reste collé sur le jeu jusqu'au lendemain
    const colles = () => [...page.querySelectorAll('.carte-menu:has(.autocollant)')];
    await ouvrir('/');
    await avancer(0);
    expect(colles().map((c) => c.getAttribute('href'))).toEqual(['/jeu/prenom']);
    expect(colles()[0].textContent).toContain(gagne);
    vi.setSystemTime(new Date(2027, 0, 5, 8));
    await ouvrir('/album');
    await ouvrir('/');
    await avancer(0);
    expect(colles()).toEqual([]);

    await ouvrir('/album');
    await avancer(0);
    cliquer(bouton(gagne));
    expect(page.querySelector('.souvenir')?.textContent).toContain('Mon prénom en morceaux, le');
    expect(page.querySelectorAll('.vide')).toHaveLength(14);
  });

  it('reprend le dernier mode joué, et la partie suspendue par les réglages', async () => {
    await ouvrir('/jeu/imagier');
    await avancer(0);
    cliquer(bouton('⚙'));
    cliquer(page.querySelectorAll<HTMLElement>('input[name=mode]')[1]);
    cliquer(bouton('Jouer'));
    const cartes = () => [...page.querySelectorAll('.carte')].map((c) => c.textContent.trim());
    const avant = cartes();
    cliquer(bouton('⚙'));
    cliquer(bouton('Reprendre'));
    expect(cartes()).toEqual(avant);
    suivi.seances.set(1, {
      debut: 1,
      profil: LEO.id,
      exercice: 'imagier',
      mode: "🕵️ Trouve l'intrus",
      niveau: '',
      nbQuestions: 10,
      resultats: [],
    });
    await ouvrir('/');
    await ouvrir('/jeu/imagier');
    await avancer(0);
    expect(page.textContent).toContain("Trouve l'intrus !");
  });

  it('aide après deux erreurs, en comptant les points un par un', async () => {
    await ouvrir('/jeu/combien');
    await avancer(0);
    const points = page.querySelectorAll('.point').length;
    const mauvaises = [...page.querySelectorAll<HTMLElement>('.carte')].filter(
      (c) => Number(c.textContent) !== points,
    );
    const eclaires = () => page.querySelectorAll('.point.eclaire').length;
    cliquer(mauvaises[0]);
    await avancer(5000);
    expect(page.querySelector('.indice')).toBeNull();
    cliquer(mauvaises[1]);
    await avancer(0);
    expect(page.querySelector('.indice')?.textContent).toContain('Comptons');
    await avancer(700);
    expect(eclaires()).toBe(1);
    await avancer(10_000);
    expect(eclaires()).toBe(points);
  });

  it("met en avant les jeux de la classe de l'enfant, et garde les autres", async () => {
    suivi.profils.set(LEO.id, { ...LEO, classe: 'CP' });
    await ouvrir('/');
    const liens = (zone: string) =>
      [...page.querySelectorAll(`${zone} a`)].map((a) => a.getAttribute('href'));
    expect(liens('.sections')).toContain('/jeu/lire-syllabes');
    expect(liens('.sections')).not.toContain('/jeu/lettres');
    expect(liens('.autres')).toContain('/jeu/lettres');
    // Les jeux de petite section sont trop loin du CP
    expect([...liens('.sections'), ...liens('.autres')]).not.toContain('/jeu/couleurs');
  });

  it('montre à un enfant de petite section les jeux de sa classe et de la suivante', async () => {
    suivi.profils.set(LEO.id, { ...LEO, classe: 'PS' });
    await ouvrir('/');
    const jeux = (zone: string) =>
      [...page.querySelectorAll(`${zone} a`)].map((a) => a.getAttribute('href')!.slice(5));
    expect(jeux('.sections')).toEqual([
      'couleurs',
      'mon-prenom',
      'pareil',
      'cris',
      'imagier',
      'formes',
      'petits-nombres',
      'traits',
      'tailles',
    ]);
    expect(jeux('.autres')).toEqual(['memory', 'syllabes', 'chat', 'combien', 'plus', 'collier']);
  });

  it('range aussi les autres jeux par classe', async () => {
    suivi.profils.set(LEO.id, { ...LEO, classe: 'GS' });
    await ouvrir('/');
    const titres = [...page.querySelectorAll('.autres .court')].map((t) => t.textContent);
    expect(titres).toEqual(['PS', 'MS', 'CP']);
    const petiteSection = page.querySelector('.autres .classe')!;
    expect(petiteSection.querySelector('a[href="/jeu/mon-prenom"]')).not.toBeNull();
  });

  it.each([
    ['GS', 'Moyen', 10],
    ['CP', 'Difficile', 20],
  ] as const)('limite le chemin des nombres selon la classe : %s', async (classe, atteint, max) => {
    suivi.profils.set(LEO.id, { ...LEO, classe });
    const chemin = JEUX.find((jeu) => jeu.exercice.id === 'chemin')!.exercice;
    // L'enfant avait atteint le plus haut niveau, avant qu'il soit réservé au CP
    suivi.seances.set(1, {
      debut: 1,
      profil: LEO.id,
      exercice: 'chemin',
      mode: null,
      niveau: chemin.niveaux.at(-1)!.nom,
      automatique: true,
      nbQuestions: 0,
      resultats: [],
    });
    await ouvrir('/jeu/chemin');
    await avancer(0);
    cliquer(bouton('⚙'));
    expect(page.textContent).toContain(`jusqu'à ${max}`);
    expect(page.textContent.includes("jusqu'à 20")).toBe(max === 20);
    cliquer(bouton('Reprendre'));
    for (const carte of page.querySelectorAll<HTMLButtonElement>('.carte')) cliquer(carte);
    await avancer(0);
    expect([...suivi.seances.values()].at(-1)).toMatchObject({
      niveau: expect.stringContaining(atteint),
      resultats: [expect.anything()],
    });
  });

  it('range les ours du plus petit au plus grand', async () => {
    await ouvrir('/jeu/tailles');
    await avancer(0);
    const ours = [...page.querySelectorAll<HTMLButtonElement>('.animal')];
    const taille = (o: HTMLElement) => Number(o.style.getPropertyValue('--taille'));
    ours.sort((a, b) => taille(a) - taille(b));
    cliquer(ours[2]);
    expect(page.querySelector('.pose')).toBeNull();
    for (const o of ours) cliquer(o);
    expect(page.querySelectorAll('.pose')).toHaveLength(3);
    expect(page.querySelector('.places.bon')).not.toBeNull();
    // Le récapitulatif éclaire une seule case à la fois, dans l'ordre, puis plus aucune
    const eclairees = () =>
      [...page.querySelectorAll('.place')].map((p) => p.classList.contains('nomme'));
    await avancer(0);
    expect(eclairees()).toEqual([true, false, false]);
    await avancer(700);
    expect(eclairees()).toEqual([false, true, false]);
    await avancer(700);
    expect(eclairees()).toEqual([false, false, true]);
    await avancer(700);
    expect(eclairees()).toEqual([false, false, false]);
  });

  it('cache les cartes du memory qui ne vont pas ensemble, et garde les paires', async () => {
    await ouvrir('/jeu/memory');
    await avancer(0);
    const cartes = [...page.querySelectorAll<HTMLButtonElement>('.carte-memory')];
    const visibles = () => cartes.filter((c) => c.classList.contains('visible'));
    const images = new Map<string, HTMLButtonElement[]>();
    for (const carte of cartes) {
      cliquer(carte);
      const image = carte.textContent.trim();
      images.set(image, [...(images.get(image) ?? []), carte]);
      // Assez pour cacher les cartes, mais pas pour passer à la grille suivante
      await avancer(1350);
    }
    // La dernière a pu rester seule : on termine la grille paire par paire
    for (const paire of images.values()) for (const carte of paire) cliquer(carte);
    for (const paire of images.values()) for (const carte of paire) cliquer(carte);
    expect(visibles()).toHaveLength(4);
    expect(page.querySelectorAll('.trouvee')).toHaveLength(4);
  });

  it('complète un sac de billes, sans pouvoir retirer celles du départ', async () => {
    const jouee = { exercice: 'boite10', mode: '👝 Compléter une collection', niveau: '' };
    const seance = { ...jouee, nbQuestions: 1, resultats: [], profil: LEO.id };
    suivi.seances.set(1, { ...seance, debut: 1 });
    await ouvrir('/jeu/boite10');
    await avancer(0);
    const tout = (s: string) => [...page.querySelectorAll<HTMLButtonElement>(s)];
    const depart = tout('.sac span.bille').length;
    const reserve = tout('.reserve button').length;
    cliquer(tout('.reserve button')[0]);
    expect(tout('.sac .bille')).toHaveLength(depart + 1);
    cliquer(tout('.sac button.bille')[0]);
    expect(tout('.reserve button')).toHaveLength(reserve);
    for (let i = depart; i < 5; i++) cliquer(tout('.reserve button')[0]);
    cliquer(tout('.valider')[0]);
    expect(page.querySelector('.sac.bon')).not.toBeNull();
  });

  it("range une image dans une boîte, sans montrer la lettre avant qu'elle soit remplie", async () => {
    await ouvrir('/jeu/lettre-son');
    await avancer(0);
    const boites = () => [...page.querySelectorAll<HTMLButtonElement>('.boite')];
    expect(page.querySelectorAll('.haut-parleur')).toHaveLength(boites().length);
    expect(page.querySelector('.lettre')).toBeNull();
    // L'image reste bloquée tant que chaque boîte n'a pas été écoutée
    const aEcouter = () => page.querySelectorAll('.a-ecouter').length;
    expect(aEcouter()).toBe(boites().length);
    for (const boite of boites()) {
      expect(page.querySelector('button.a-ranger')).toBeNull();
      cliquer(boite);
      await avancer(0);
    }
    expect(aEcouter()).toBe(0);
    expect(page.querySelector('.boite.faux, .boite.bon')).toBeNull();
    const image = page.querySelector('button.a-ranger')!.textContent.trim();
    expect(page.querySelector('.mot .premiere')!.textContent).toHaveLength(1);
    for (const boite of boites()) cliquer(boite);
    expect(page.querySelector('.boite.bon')?.textContent).toContain(image);
    expect(page.querySelector('.a-ranger')).toBeNull();
    // Deux boîtes de trois images : aucune ne peut être remplie dès la première
    expect(page.querySelector('.lettre')).toBeNull();
  });

  it('pose les traits au sol après une erreur', async () => {
    await ouvrir('/jeu/traits');
    await avancer(0);
    const traits = [...page.querySelectorAll<HTMLElement>('.case')];
    const longueur = (c: HTMLElement) =>
      Number(c.querySelector<HTMLElement>('.trait')!.style.getPropertyValue('--longueur'));
    traits.sort((a, b) => longueur(a) - longueur(b));
    cliquer(traits[0]);
    await avancer(0);
    expect(page.querySelector('.indice')?.textContent).toContain('par terre');
    cliquer(traits.at(-1)!);
    expect(page.querySelector('.case.bon')).toBe(traits.at(-1));
  });

  it('assemble une syllabe, et laisse disponible une lettre refusée', async () => {
    await ouvrir('/jeu/lire-syllabes');
    await avancer(0);
    cliquer(bouton('⚙'));
    cliquer(page.querySelectorAll<HTMLElement>('input[name=mode]')[1]);
    cliquer(bouton('Jouer'));
    const tuiles = () => [...page.querySelectorAll<HTMLButtonElement>('.carte')];
    // La voyelle n'a pas sa place dans la première case
    const voyelle = tuiles().find((t) => t.classList.contains('voyelle'))!;
    cliquer(voyelle);
    expect(voyelle.disabled).toBe(false);
    // On essaie chaque lettre : seules les bonnes se placent, dans l'ordre
    for (const _ of [1, 2]) for (const tuile of tuiles()) cliquer(tuile);
    expect(page.querySelector('.cases.bon')?.textContent.trim()).toMatch(/^[a-zé]{2}$/);
    await avancer(2000);
    const [{ resultats }] = suivi.seances.values();
    expect(resultats[0].erreurs).toBeGreaterThan(0);
  });

  it('construit un nombre avec des barres de dix et des cubes', async () => {
    await ouvrir('/jeu/dizaines');
    await avancer(0);
    cliquer(bouton('⚙'));
    cliquer(page.querySelectorAll<HTMLElement>('input[name=mode]')[1]);
    cliquer(bouton('Jouer'));
    const nombre = Number(page.querySelector('.modele')?.textContent);
    // Pas plus de neuf cubes : le dixième se prend en barre
    for (let i = 0; i < 12; i++) cliquer(page.querySelector<HTMLElement>('.un')!);
    expect(page.querySelectorAll('.cube')).toHaveLength(9);
    for (let i = 9; i > nombre % 10; i--) cliquer(page.querySelector<HTMLElement>('.cube')!);
    for (let i = 0; i < Math.floor(nombre / 10); i++) cliquer(bouton('+ 10'));
    cliquer(bouton('Voilà'));
    expect(page.querySelector('.materiel.bon')).not.toBeNull();
  });

  it("n'avance pas une partie que l'enfant a quittée", async () => {
    await ouvrir('/jeu/syllabes');
    await avancer(0);
    const emoji = page.querySelector('.image')!.textContent;
    const { syllabes } = MOTS.find((m) => m.emoji === emoji)!;
    for (let coup = 0; coup < syllabes!; coup++) {
      cliquer(page.querySelector<HTMLElement>('.tambour')!);
    }
    cliquer(bouton("C'est fini"));
    await ouvrir('/');
    await avancer(5000);
    expect(page.querySelector('.classes')).not.toBeNull();
    expect([...suivi.seances.values()][0].resultats).toHaveLength(1);
  });

  it('fait revenir une question ratée la veille, au dernier niveau automatique', async () => {
    const jeu = JEUX.find((j) => j.exercice.id === 'combien')!.exercice;
    suivi.seances.set(1, {
      debut: Date.now() - 24 * 3_600_000,
      profil: LEO.id,
      exercice: 'combien',
      mode: null,
      niveau: jeu.niveaux[2].nom,
      automatique: true,
      nbQuestions: 10,
      resultats: [{ notion: '9 points', erreurs: 1, duree: 0 }],
    });
    await ouvrir('/jeu/combien');
    await avancer(0);
    expect(page.querySelectorAll('.de')).toHaveLength(2);
    const points = () => page.querySelectorAll('.point').length;
    const premiere = points();
    cliquer(
      [...page.querySelectorAll<HTMLElement>('.carte')].find(
        (c) => Number(c.textContent) === premiere,
      )!,
    );
    await avancer(2000);
    expect(points()).toBe(9);
  });

  describe('Profils', () => {
    it('demande le prénom la première fois, puis ouvre le menu', async () => {
      suivi.profils.clear();
      await ouvrir('/');
      expect(page.textContent).toContain('Bienvenue');
      const champ = page.querySelector('input')!;
      champ.value = '123';
      cliquer(bouton('Commencer'));
      await avancer(0);
      expect(suivi.profils.size).toBe(0);
      champ.value = ' Zoé ';
      cliquer(bouton('Commencer'));
      await avancer(0);
      expect([...suivi.profils.values()]).toMatchObject([{ prenom: 'Zoé' }]);
      expect(page.querySelector('.joueur')?.textContent).toContain('Zoé');
    });

    it("demande qui joue, et range la partie avec les résultats de l'enfant choisi", async () => {
      suivi.profils.set(ZOE.id, ZOE);
      await ouvrir('/jeu/prenom');
      expect(page.textContent).toContain('Qui joue ?');
      cliquer(bouton('Zoé'));
      await avancer(0);
      expect(page.querySelector('.joueur')?.textContent).toContain('Zoé');

      await ouvrir('/jeu/prenom');
      await avancer(0);
      for (const lettre of 'ZOÉ') cliquer(bouton(lettre));
      await avancer(2000);
      expect([...suivi.seances.values()]).toMatchObject([{ profil: 'zoe', mode: '😀 Mon prénom' }]);
    });
  });

  describe('Espace parent', () => {
    const repondre = async (juste: boolean) => {
      const [a, b] = page.querySelector('label')!.textContent.match(/\d+/g)!.map(Number);
      page.querySelector('input')!.value = String(juste ? a * b : a * b + 1);
      cliquer(bouton('Entrer'));
      await vi.dynamicImportSettled();
      await avancer(0);
      page = harnais.fixture.nativeElement;
    };

    it('demande une multiplication, et la redemande après être sorti', async () => {
      await ouvrir('/parent');
      await repondre(false);
      expect(page.textContent).toContain('Voici une autre opération');
      await repondre(true);
      expect(page.querySelector('h2')?.textContent).toBe('Espace parent');

      await ouvrir('/');
      await ouvrir('/parent');
      expect(page.textContent).toContain('Combien font');
    });

    it("propose un planning adapté, qui ne remplace l'actuel qu'avec l'accord du parent", async () => {
      const actuel = PLANNING_VIDE.map(() => ['lettres']);
      suivi.plannings.set(LEO.id, actuel);
      for (let i = 0; i < 3; i++) {
        suivi.seances.set(i, {
          debut: Date.now() - i * 1000,
          profil: LEO.id,
          exercice: 'plus',
          mode: null,
          niveau: '',
          nbQuestions: 10,
          resultats: Array.from({ length: 10 }, () => ({ notion: 'x', erreurs: 1, duree: 0 })),
        });
      }
      await ouvrir('/parent');
      await repondre(true);
      const points = page.querySelector('app-points-a-travailler')!;
      expect(points.querySelector('.inconnu')?.textContent).toContain('Langage et lecture');
      expect(points.querySelector('.a-travailler')?.textContent).toContain('0 sur 30');

      cliquer(bouton('Proposer un planning'));
      await avancer(0);
      expect(page.textContent).toContain('elle remplacera le planning actuel');
      cliquer(page.querySelector<HTMLElement>('app-editeur-planning input')!);
      await avancer(0);
      expect(suivi.plannings.get(LEO.id)).toBe(actuel);
      cliquer(bouton('Annuler'));
      await avancer(0);
      expect(page.querySelector('.proposition')).toBeNull();
      expect(suivi.plannings.get(LEO.id)).toBe(actuel);

      cliquer(bouton('Proposer un planning'));
      await avancer(0);
      cliquer(bouton('Garder ce planning'));
      await avancer(0);
      expect(suivi.plannings.get(LEO.id)![0]).toContain('plus');
      expect(page.querySelector('.proposition')).toBeNull();
    });

    it('garde des notes datées, que le parent peut modifier et supprimer', async () => {
      suivi.profils.set(ZOE.id, ZOE);
      vi.setSystemTime(new Date(2026, 11, 29, 12));
      await ouvrir('/parent');
      await repondre(true);
      cliquer(bouton('Notes'));
      const ecrire = (texte: string, date?: string) => {
        const champ = page.querySelector('textarea')!;
        champ.value = texte;
        champ.dispatchEvent(new Event('input'));
        if (date) page.querySelector<HTMLInputElement>('input[type=date]')!.value = date;
        harnais.detectChanges();
      };
      const noter = async (texte: string, date?: string) => {
        ecrire(texte, date);
        cliquer(bouton('Ajouter la note'));
        await avancer(0);
      };
      await noter('Compte seul.', '2027-01-15');
      expect(page.textContent).toContain('ou une date passée');
      await noter('Compte seul.', '2026-12-10');
      expect(page.querySelector('textarea')!.value).toBe('');
      await noter('Reconnaît le A.', '2026-12-20');
      const [recente, ancienne] = page.querySelectorAll<HTMLElement>('article');
      expect(recente.textContent).toContain('dimanche 20 décembre 2026');
      expect(ancienne.textContent).toContain('Compte seul.');

      // Un texte commencé reste avec son enfant
      ecrire('Pas fini');
      const choisir = async (id: string) => {
        const choix = page.querySelector<HTMLSelectElement>('[aria-label=Enfant]')!;
        choix.value = id;
        choix.dispatchEvent(new Event('change'));
        await avancer(0);
      };
      await choisir(ZOE.id);
      expect(page.querySelector('textarea')!.value).toBe('');
      expect(page.textContent).toContain('Pas encore de note');
      await choisir(LEO.id);
      expect(page.querySelector('textarea')!.value).toBe('Pas fini');

      cliquer(bouton('Modifier'));
      const champ = page.querySelector<HTMLTextAreaElement>('article textarea')!;
      expect(champ.value).toBe('Reconnaît le A.');
      champ.value = 'Reconnaît le A et le B.';
      champ.dispatchEvent(new Event('input'));
      cliquer(bouton('Enregistrer'));
      await avancer(0);
      expect(page.querySelector('article')!.textContent).toContain('Reconnaît le A et le B.');
      expect(page.querySelector('article')!.textContent).toContain('Modifiée le');

      cliquer(bouton('Supprimer'));
      expect(suivi.notes.size).toBe(2);
      cliquer(bouton('Oui, supprimer'));
      await avancer(0);
      expect([...suivi.notes.values()].map((n) => n.texte)).toEqual(['Compte seul.']);

      // Même sans partie jouée, les notes peuvent être exportées, ou laissées de côté
      cliquer(bouton('Résultats'));
      cliquer(bouton('30 derniers jours'));
      expect(bouton('Exporter en PDF').disabled).toBe(false);
      cliquer(page.querySelector<HTMLElement>('.export input')!);
      expect(bouton('Exporter en PDF').disabled).toBe(true);
    });

    it('montre un enfant à la fois, et permet de le modifier ou de le supprimer', async () => {
      suivi.profils.set(ZOE.id, ZOE);
      const partie = { exercice: 'plus', mode: null, niveau: '', nbQuestions: 1 };
      const resultats = [{ notion: 'x', erreurs: 0, duree: 0 }];
      suivi.seances.set(1, { ...partie, debut: Date.now(), profil: LEO.id, resultats });
      await ouvrir('/parent');
      await repondre(true);
      expect(page.querySelector('.chiffres dd')?.textContent).toBe('1');
      const choix = page.querySelector<HTMLSelectElement>('[aria-label=Enfant]')!;
      choix.value = ZOE.id;
      choix.dispatchEvent(new Event('change'));
      await avancer(0);
      expect(page.textContent).toContain('Aucune partie jouée');
      cliquer(bouton('Depuis le début'));

      // Le planning de Zoé, puis sa copie pour Léo
      cliquer(bouton('Planning'));
      await avancer(0);
      cliquer(page.querySelector<HTMLElement>('app-editeur-planning input')!);
      await avancer(0);
      expect([...suivi.plannings.keys()]).toEqual([ZOE.id]);
      cliquer(page.querySelector<HTMLElement>('.option input')!);
      await avancer(0);
      expect(suivi.profils.get(ZOE.id)?.seulementPrevus).toBe(true);
      expect(suivi.profils.get(LEO.id)?.seulementPrevus).toBeUndefined();
      cliquer(bouton('Copier ce planning'));
      cliquer(bouton('Oui, remplacer'));
      await avancer(0);
      expect(suivi.plannings.get(LEO.id)).toEqual(suivi.plannings.get(ZOE.id));
      expect(suivi.profils.get(LEO.id)?.seulementPrevus).toBe(true);

      // Les choix faits dans un onglet sont gardés quand on y revient
      cliquer(bouton('Résultats'));
      expect(bouton('Depuis le début').getAttribute('aria-pressed')).toBe('true');

      cliquer(bouton('Enfants'));
      expect(page.textContent).toContain('1 partie, 100 %');
      cliquer(page.querySelector<HTMLElement>('[aria-label="Modifier Léo"]')!);
      page.querySelector<HTMLInputElement>('app-gestion-enfants input')!.value = 'Léon';
      page.querySelectorAll<HTMLInputElement>('app-gestion-enfants input')[1].value = 'Petit';
      cliquer(bouton('🦄'));
      cliquer(bouton('Enregistrer'));
      await avancer(0);
      expect(suivi.profils.get(LEO.id)).toEqual({
        seulementPrevus: true,
        id: LEO.id,
        prenom: 'Léon',
        nom: 'Petit',
        emoji: '🦄',
      });

      cliquer(page.querySelector<HTMLElement>('[aria-label="Modifier Zoé"]')!);
      cliquer(bouton('Supprimer cet enfant'));
      expect(suivi.profils.size).toBe(2);
      cliquer(bouton('Oui, tout supprimer'));
      await avancer(0);
      expect([...suivi.profils.keys()]).toEqual([LEO.id]);
      expect(page.querySelector('[aria-label=Enfant]')).toBeNull();
    });

    it("laisse l'adulte afficher le château, pour un enfant ou pour tous", async () => {
      suivi.profils.set(ZOE.id, ZOE);
      const histoire = { personnage: PERSONNAGE_DE_DEPART, difficulte: 0, atteinte: 2 } as const;
      suivi.chateaux.set(LEO.id, { ...histoire, resultats: {} });
      await ouvrir('/parent');
      await repondre(true);
      cliquer(bouton('Planning'));
      await avancer(0);
      const caseChateau = () => page.querySelector<HTMLInputElement>('.chateau input')!;
      expect(caseChateau().checked).toBe(false);
      expect(page.querySelector('.chateau button')).toBeNull();
      cliquer(caseChateau());
      await avancer(0);
      expect([LEO, ZOE].map((p) => !!suivi.profils.get(p.id)?.chateau)).toEqual([true, false]);
      cliquer(bouton('Afficher aussi pour tous les enfants'));
      await avancer(0);
      expect(suivi.profils.get(ZOE.id)?.chateau).toBe(true);
      expect(page.querySelector('.chateau button')).toBeNull();
      cliquer(caseChateau());
      await avancer(0);
      expect([LEO, ZOE].map((p) => !!suivi.profils.get(p.id)?.chateau)).toEqual([false, true]);
      expect(suivi.chateaux.get(LEO.id)?.atteinte).toBe(2);
    });

    it('sépare les enfants par année scolaire', async () => {
      vi.setSystemTime(new Date(2026, 11, 24));
      suivi.profils.set(ZOE.id, ZOE);
      await ouvrir('/parent');
      await repondre(true);
      cliquer(bouton('Enfants'));
      const enfants = () =>
        [...page.querySelectorAll('app-gestion-enfants li strong')].map((e) =>
          e.textContent.trim(),
        );
      const creerGroupe = async () => {
        cliquer(bouton('Créer'));
        await avancer(0);
      };
      cliquer(bouton('Séparer les enfants'));
      await creerGroupe();
      expect(page.querySelector('app-gestion-groupes h4')?.textContent).toBe('2026-2027');
      expect(enfants()).toEqual(['Léo', 'Zoé']);

      // L'année suivante commence vide, et la classe actuelle continue de jouer
      cliquer(bouton('Nouveau groupe'));
      await creerGroupe();
      expect(page.querySelector('app-gestion-groupes h4')?.textContent).toBe('2027-2028');
      expect(enfants()).toEqual([]);
      page.querySelector<HTMLInputElement>('app-saisie-prenom input')!.value = 'Ana';
      cliquer(bouton('Ajouter'));
      await avancer(0);
      expect(enfants()).toEqual(['Ana']);

      const quiJoue = async () => {
        await ouvrir('/profils');
        return [...page.querySelectorAll('nav button')].map((b) =>
          b.textContent.replace(/[^\p{L}]/gu, ''),
        );
      };
      expect(bouton('Faire jouer ce groupe')).toBeDefined();
      expect(await quiJoue()).toEqual(['Léo', 'Zoé']);

      await ouvrir('/parent');
      await repondre(true);
      cliquer(bouton('Enfants'));
      const choix = page.querySelector<HTMLSelectElement>('[aria-label=Groupe]')!;
      choix.value = choix.options[1].value;
      choix.dispatchEvent(new Event('change'));
      await avancer(0);
      cliquer(bouton('Faire jouer ce groupe'));
      expect(await quiJoue()).toEqual(['Ana']);
    });

    it('propose une activité avec de vrais objets, en commençant par ce qui est difficile', async () => {
      const resultats = Array.from({ length: 3 }, () => ({
        notion: '4 points',
        erreurs: 1,
        duree: 0,
      }));
      const partie = { exercice: 'combien', mode: null, niveau: '', nbQuestions: 3, resultats };
      suivi.seances.set(1, { ...partie, debut: Date.now(), profil: LEO.id });
      await ouvrir('/parent');
      await repondre(true);
      cliquer(bouton('Activités'));
      const activites = [...page.querySelectorAll('app-onglet-activites .activites > li')];
      expect(activites).toHaveLength(JEUX.length);
      expect(activites[0].textContent).toContain('Le plus utile pour Léo en ce moment : 4 points');
    });

    it("montre l'histoire du château de l'enfant", async () => {
      suivi.chateaux.set(LEO.id, {
        personnage: PERSONNAGE_DE_DEPART,
        difficulte: 0,
        atteinte: 2,
        resultats: {
          archers: [
            { notion: 'la lettre A', erreurs: 0, aide: false },
            { notion: 'la lettre B', erreurs: 2, aide: true },
          ],
        },
      });
      await ouvrir('/parent');
      await repondre(true);
      await avancer(0);
      const bloc = page.querySelector('app-resultats-chateau')!.textContent;
      expect(bloc).toContain('2 épreuves gagnées sur 9, niveau facile');
      expect(bloc).toContain('1 sur 2');
      expect(bloc).toContain('la lettre B');
      expect(bloc).not.toContain('la lettre A');
    });

    it('explique les données gardées, et prépare le mot aux parents', async () => {
      await ouvrir('/parent');
      await repondre(true);
      cliquer(bouton('Données'));
      const lire = (zone: string) => page.querySelector(zone)!.textContent.replace(/\s+/g, ' ');
      expect(lire('.attention')).toContain('service en ligne');
      const ecole = page.querySelector<HTMLInputElement>('[name=ecole]')!;
      ecole.value = 'École des Tilleuls';
      ecole.dispatchEvent(new Event('input'));
      harnais.detectChanges();
      expect(lire('article')).toContain('École : École des Tilleuls');
      expect(lire('article')).toContain('peuvent être transmises à ce service');
    });

    it("prévient l'adulte que les repères montent, avec ses propres valeurs", async () => {
      vi.setSystemTime(new Date(2026, 11, 30, 12));
      suivi.reperes = { ...REPERES_DE_BASE, hiver: { travailler: 0.55, aisance: 0.75 } };
      await ouvrir('/parent');
      await repondre(true);
      const texte = () => page.querySelector('.annonce')?.textContent.replace(/\s+/g, ' ');
      expect(texte()).toContain('Les repères vont monter le 1er janvier 2027');
      expect(texte()).toContain('moins de 55 % de réussite du premier coup (au lieu de 50 %)');
      cliquer(bouton("J'ai compris"));
      await avancer(0);
      expect(texte()).toBeUndefined();
      expect(suivi.annonceLue).toBe('2027-hiver');
    });

    it("laisse l'adulte modifier les pourcentages, puis revenir à ceux de base", async () => {
      vi.setSystemTime(new Date(2026, 9, 15, 12));
      for (let i = 0; i < 3; i++) {
        suivi.seances.set(i, {
          debut: Date.now() - i * 1000,
          profil: LEO.id,
          exercice: 'marchand',
          mode: null,
          niveau: '',
          nbQuestions: 10,
          resultats: Array.from({ length: 10 }, (_, q) => ({
            notion: 'x',
            erreurs: q < 6 ? 0 : 1,
            duree: 0,
          })),
        });
      }
      await ouvrir('/parent');
      await repondre(true);
      const maths = () => page.querySelectorAll('.domaines section')[1].className;
      const ecrire = (nom: string, valeur: string) =>
        (page.querySelector<HTMLInputElement>(`[name=${nom}]`)!.value = valeur);
      expect(maths()).toContain('en-progres');

      cliquer(bouton('Modifier les repères'));
      ecrire('automne-travailler', '80');
      cliquer(bouton('Enregistrer'));
      expect(page.textContent).toContain('doit être plus haut');
      ecrire('automne-travailler', '65');
      cliquer(bouton('Enregistrer'));
      await avancer(0);
      expect(maths()).toContain('a-travailler');
      expect(suivi.reperes.automne).toEqual({ travailler: 0.65, aisance: 0.7 });

      cliquer(bouton('Modifier les repères'));
      cliquer(bouton('Revenir aux valeurs de base'));
      await avancer(0);
      expect(maths()).toContain('en-progres');
      expect(suivi.reperes).toBe(REPERES_DE_BASE);
    });

    it("mène d'un premier essai très difficile à l'activité à revoir ensemble", async () => {
      const resultats = Array.from({ length: 10 }, (_, i) => ({
        notion: `${i}`,
        erreurs: i < 3 ? 0 : 1,
        duree: 0,
      }));
      const partie = { exercice: 'marchand', mode: null, niveau: '', nbQuestions: 10, resultats };
      suivi.seances.set(1, { ...partie, debut: Date.now(), profil: LEO.id });
      await ouvrir('/parent');
      await repondre(true);
      expect(page.querySelector('.aide')!.textContent.replace(/\s/g, ' ')).toContain(
        'Premiers essais difficiles dans « Le marchand »',
      );
      cliquer(bouton("Voir l'activité"));
      const premiere = page.querySelector('app-onglet-activites .activites > li')!;
      expect(premiere.querySelector('h3')!.textContent).toContain('Le marchand');
      expect(premiere.textContent).toContain('Premiers essais difficiles');
    });

    it('efface un groupe à la date choisie, après un rappel', async () => {
      vi.setSystemTime(new Date(2027, 5, 1));
      suivi.profils.set(ZOE.id, ZOE);
      await ouvrir('/parent');
      await repondre(true);
      cliquer(bouton('Enfants'));
      cliquer(bouton('Séparer les enfants'));
      const date = () => page.querySelector<HTMLInputElement>('input[type=date]')!;
      date().value = '2027-06-01';
      cliquer(bouton('Créer'));
      await avancer(0);
      expect(page.textContent).toContain('Choisis une date à partir de demain');
      date().value = '2027-08-31';
      cliquer(bouton('Créer'));
      await avancer(0);
      expect(page.textContent).toContain('Sera effacé avec ses enfants le 31 août 2027');
      expect([...suivi.groupes.values()][0].expiration).toBe('2027-08-31');

      const echeances = TestBed.inject(Echeances);
      vi.setSystemTime(new Date(2027, 7, 24));
      await ouvrir('/profils');
      expect(echeances.rappel()?.expiration).toBe('2027-08-31');
      echeances.rappelLu();
      await ouvrir('/');
      expect(echeances.rappel()).toBeNull();
      await ouvrir('/profils');
      vi.setSystemTime(new Date(2027, 7, 30, 23, 59));
      await ouvrir('/');
      expect(echeances.rappel()).not.toBeNull();
      expect(suivi.profils.size).toBe(2);

      vi.setSystemTime(new Date(2027, 7, 31, 0, 1));
      await ouvrir('/profils');
      await ouvrir('/');
      expect(suivi.profils.size + suivi.groupes.size).toBe(0);
      expect(echeances.rappel()).toBeNull();
      expect(echeances.nouveaux()).toEqual([{ nom: '2026-2027', enfants: 2, date: Date.now() }]);
      expect(page.textContent).toContain('Bienvenue');
      echeances.marquerVus();
      expect(echeances.nouveaux()).toEqual([]);
      expect(JSON.parse(localStorage.getItem('groupes-effaces')!)).toHaveLength(1);
    });

    it('montre les phrases enregistrées par le parent, et en enregistre au micro', async () => {
      await ouvrir('/parent');
      await repondre(true);
      cliquer(bouton('Ta voix'));
      const liste = [...page.querySelectorAll('details')].find((d) =>
        d.textContent.includes('Liste des phrases'),
      )!;
      liste.open = true;
      liste.dispatchEvent(new Event('toggle'));
      await avancer(0);
      expect(liste.querySelector('.etat')?.textContent).toMatch(/1 phrase enregistrée sur \d{3}/);
      const avecTaVoix = () =>
        [...liste.querySelectorAll('li')]
          .filter((l) => l.textContent.includes('Ta voix'))
          .map((l) => l.querySelector('.nom')!.textContent.trim());
      expect(avecTaVoix()).toEqual(['bravo-1.mp3']);

      // Puis au micro : un essai silencieux, et un essai réussi
      const micro = TestBed.inject(Micro);
      vi.spyOn(micro, 'demarrer').mockResolvedValue(true);
      const arreter = vi.spyOn(micro, 'arreter').mockResolvedValue(null);
      const ligne = [...liste.querySelectorAll('li')][1];
      const enregistrer = async () => {
        cliquer(ligne.querySelector<HTMLElement>('.actions button')!);
        await avancer(0);
        expect(ligne.textContent).toContain('Parle maintenant');
        cliquer(bouton('Arrêter'));
        await avancer(0);
      };
      await enregistrer();
      expect(ligne.textContent).toContain("Je n'ai rien entendu");
      expect(avecTaVoix()).toHaveLength(1);
      arreter.mockResolvedValue(new ArrayBuffer(4));
      await enregistrer();
      expect(avecTaVoix()).toEqual(['bravo-1.mp3', 'bravo-2.mp3']);

      cliquer(bouton('Effacer'));
      await avancer(0);
      expect(avecTaVoix()).toEqual(['bravo-1.mp3']);
    });

    it("affiche au menu les jeux prévus aujourd'hui, et coche ceux qui sont finis", async () => {
      const resultat = { notion: 'x', erreurs: 0, duree: 0 };
      suivi.plannings.set(
        LEO.id,
        PLANNING_VIDE.map(() => ['lettres', 'plus']),
      );
      suivi.seances.set(1, {
        debut: Date.now(),
        profil: LEO.id,
        exercice: 'plus',
        mode: null,
        niveau: '',
        nbQuestions: 1,
        resultats: [resultat],
      });
      await ouvrir('/');
      await avancer(0);
      expect(page.querySelectorAll('.programme .carte-menu')).toHaveLength(2);
      expect(page.querySelector('.programme .fait')?.textContent).toContain('Qui en a le plus');
      expect(page.querySelectorAll('.bloque')).toHaveLength(0);
    });

    it('grise les autres jeux avec « Seulement les jeux prévus », puis les débloque', async () => {
      suivi.profils.set(LEO.id, { ...LEO, seulementPrevus: true, chateau: true });
      suivi.plannings.set(
        LEO.id,
        PLANNING_VIDE.map(() => ['lettres', 'plus']),
      );
      const finir = (debut: number, exercice: string) =>
        suivi.seances.set(debut, {
          debut,
          profil: LEO.id,
          exercice,
          mode: null,
          niveau: '',
          nbQuestions: 1,
          resultats: [{ notion: 'x', erreurs: 0, duree: 0 }],
        });
      const bloques = () => [...page.querySelectorAll<HTMLElement>('.bloque')];

      finir(Date.now(), 'plus');
      await ouvrir('/');
      await avancer(0);
      expect(bloques()).toHaveLength(JEUX.length - 1); // le château attend aussi
      expect(bloques().every((b) => !b.hasAttribute('href'))).toBe(true);
      // Toucher un jeu grisé montre celui qu'il reste à terminer
      cliquer(bloques()[0]);
      expect(page.querySelector('.rappel')?.textContent).toContain('Les lettres');

      await ouvrir('/album');
      finir(Date.now() + 1, 'lettres');
      await ouvrir('/');
      await avancer(0);
      expect(bloques()).toHaveLength(0);
      expect(page.querySelector('.programme h2')?.textContent).toContain('débloqués');
    });

    it("laisse tous les jeux ouverts un jour où rien n'est prévu", async () => {
      suivi.profils.set(LEO.id, { ...LEO, seulementPrevus: true });
      await ouvrir('/');
      await avancer(0);
      expect(page.querySelectorAll('.bloque')).toHaveLength(0);
    });
  });
});
