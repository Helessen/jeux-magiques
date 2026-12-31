import 'fake-indexeddb/auto';
import { PERSONNAGE_DE_DEPART } from '../chateau/personnage';
import { IDBFactory } from 'fake-indexeddb';
import { openDB } from 'idb';
import { basculer, PLANNING_VIDE } from '../suivi/planning';
import { Seance } from '../suivi/seance';
import { REPERES_DE_BASE } from '../suivi/seuils';
import { Suivi } from './suivi';

const seance = (debut: number, trouvees: number, profil?: string) => ({
  debut,
  ...(profil && { profil }),
  exercice: 'lettres',
  mode: null,
  niveau: 'Facile',
  nbQuestions: 10,
  resultats: Array.from({ length: trouvees }, () => ({ notion: 'A', erreurs: 0, duree: 1 })),
});

const profil = (id: string) => ({ id, prenom: id, emoji: '🐱' });
const note = (id: string, profil: string) => ({
  id,
  profil,
  date: '2026-12-01',
  texte: 'Compte seul.',
  creee: 1,
});
const debuts = (seances: Seance[]) => seances.map((s) => s.debut);

const HISTOIRE = {
  personnage: PERSONNAGE_DE_DEPART,
  difficulte: 0 as const,
  atteinte: 2,
  resultats: {},
};

describe('Suivi', () => {
  beforeEach(() => vi.stubGlobal('indexedDB', new IDBFactory()));
  afterEach(() => vi.unstubAllGlobals());

  it("sépare les parties de chaque enfant, et n'efface que celles de l'enfant supprimé", async () => {
    const suivi = new Suivi();
    await suivi.ajouterProfil(profil('lea'));
    await suivi.ajouterProfil(profil('tom'));
    await suivi.enregistrer(seance(300, 1, 'lea'));
    await suivi.enregistrer(seance(200, 1, 'tom'));
    await suivi.enregistrer(seance(100, 1, 'lea'));
    expect(debuts(await suivi.lireSeances('lea'))).toEqual([100, 300]);
    expect(debuts(await suivi.lireSeances())).toEqual([100, 200, 300]);

    await suivi.supprimerProfil('lea');
    expect(debuts(await suivi.lireSeances())).toEqual([200]);
    expect(await suivi.lireProfils()).toEqual([profil('tom')]);
  });

  it("donne au premier enfant ce qui existait avant l'arrivée des profils", async () => {
    const planning = basculer(PLANNING_VIDE, 2, 'plus');
    const ancienne = await openDB('jeux-magiques', 1, {
      upgrade(base) {
        base.createObjectStore('seances', { keyPath: 'debut' });
        base.createObjectStore('reglages');
      },
    });
    await ancienne.put('seances', seance(100, 2));
    await ancienne.put('seances', seance(200, 3));
    await ancienne.put('reglages', planning, 'planning');
    ancienne.close();

    const suivi = new Suivi();
    expect(debuts(await suivi.lireSeances())).toEqual([100, 200]);
    await suivi.ajouterProfil(profil('lea'));
    await suivi.ajouterProfil(profil('tom'));
    expect(await suivi.lireSeances('lea')).toEqual([seance(100, 2, 'lea'), seance(200, 3, 'lea')]);
    expect(await suivi.lirePlanning('lea')).toEqual(planning);
    expect(await suivi.lireSeances('tom')).toEqual([]);
    expect(await suivi.lirePlanning('tom')).toEqual(PLANNING_VIDE);
  });

  it('range les enfants déjà créés dans le premier groupe, et supprime un groupe entier', async () => {
    // La version précédente de l'application, avec un profil mais sans groupe
    const ancienne = await openDB('jeux-magiques', 2, {
      upgrade(base) {
        const seances = base.createObjectStore('seances', { keyPath: 'debut' });
        seances.createIndex('profil', 'profil');
        base.createObjectStore('reglages');
        base.createObjectStore('profils', { keyPath: 'id' });
      },
    });
    await ancienne.put('profils', profil('lea'));
    await ancienne.put('seances', seance(100, 1, 'lea'));
    ancienne.close();

    const suivi = new Suivi();
    const lea = { ...profil('lea'), groupe: 'g1' };
    const tom = { ...profil('tom'), groupe: 'g2' };
    await suivi.ajouterGroupe({ id: 'g1', nom: '2026-2027' });
    await suivi.ajouterGroupe({ id: 'g2', nom: '2027-2028' });
    await suivi.ajouterProfil(tom);
    await suivi.enregistrer(seance(200, 1, 'tom'));
    expect(await suivi.lireProfils()).toEqual([lea, tom]);

    await suivi.supprimerGroupe('g2');
    expect(await suivi.lireProfils()).toEqual([lea]);
    expect(debuts(await suivi.lireSeances())).toEqual([100]);

    // Le dernier groupe disparaît sans ses enfants
    await suivi.supprimerGroupe('g1');
    expect(await suivi.lireProfils()).toEqual([profil('lea')]);
    expect(await suivi.lireGroupes()).toEqual([]);
    expect(debuts(await suivi.lireSeances())).toEqual([100]);
  });

  it("efface un groupe avec ses enfants même s'il est seul, et importe un fichier", async () => {
    const suivi = new Suivi();
    const groupe = { id: 'g1', nom: 'CP', expiration: '2027-08-31' };
    const lea = { ...profil('lea'), groupe: 'g1' };
    const planning = basculer(PLANNING_VIDE, 2, 'plus');
    await suivi.importer({
      groupes: [groupe],
      profils: [lea],
      plannings: new Map([['lea', planning]]),
      chateaux: new Map([['lea', HISTOIRE]]),
      seances: [seance(100, 1, 'lea')],
      notes: [note('n1', 'lea')],
    });
    expect(await suivi.lireNotes('lea')).toEqual([note('n1', 'lea')]);
    expect(await suivi.lireGroupes()).toEqual([groupe]);
    expect(await suivi.lireProfils()).toEqual([lea]);
    expect(await suivi.lirePlanning('lea')).toEqual(planning);
    expect(await suivi.lireSeances('lea')).toHaveLength(1);
    expect(await suivi.lireChateau('lea')).toEqual(HISTOIRE);

    await suivi.effacerGroupe('g1');
    expect(await suivi.lireGroupes()).toEqual([]);
    expect(await suivi.lireProfils()).toEqual([]);
    expect(await suivi.lireSeances()).toEqual([]);
    expect(await suivi.lireNotes()).toEqual([]);
    expect(await suivi.lirePlanning('lea')).toEqual(PLANNING_VIDE);
    expect(await suivi.lireChateau('lea')).toBeNull();
  });

  it('met à jour une partie en cours, et retrouve tout après un redémarrage', async () => {
    const suivi = new Suivi();
    await suivi.enregistrer(seance(200, 1));
    await suivi.enregistrer(seance(100, 3));
    await suivi.enregistrer(seance(200, 2));

    const seances = await new Suivi().lireSeances();
    expect(seances.map((s) => [s.debut, s.resultats.length])).toEqual([
      [100, 3],
      [200, 2],
    ]);
  });

  it('garde le planning, vide au départ', async () => {
    const suivi = new Suivi();
    expect(await suivi.lirePlanning('lea')).toEqual(PLANNING_VIDE);
    const planning = basculer(PLANNING_VIDE, 0, 'lettres');
    await suivi.enregistrerPlanning('lea', planning);
    expect(await new Suivi().lirePlanning('lea')).toEqual(planning);
    expect(await suivi.lirePlanning('tom')).toEqual(PLANNING_VIDE);
  });

  it('garde les repères modifiés, et oublie ceux qui sont revenus à la base', async () => {
    const suivi = new Suivi();
    expect(await suivi.lireReperes()).toBe(REPERES_DE_BASE);
    expect(await suivi.lireAnnonceLue()).toBeNull();
    await suivi.enregistrerAnnonceLue('2027-hiver');
    expect(await new Suivi().lireAnnonceLue()).toBe('2027-hiver');
    const reperes = { ...REPERES_DE_BASE, premiersEssais: 0.2 };
    await suivi.enregistrerReperes(reperes);
    expect(await new Suivi().lireReperes()).toEqual(reperes);
    await suivi.enregistrerReperes(REPERES_DE_BASE);
    expect(await new Suivi().lireReperes()).toBe(REPERES_DE_BASE);
  });

  it("garde toutes les données d'avant l'arrivée des notes", async () => {
    const planning = basculer(PLANNING_VIDE, 2, 'plus');
    const groupe = { id: 'g1', nom: '2026-2027', expiration: '2027-08-31' };
    const lea = { ...profil('lea'), groupe: 'g1' };
    const ancienne = await openDB('jeux-magiques', 3, {
      upgrade(base) {
        const seances = base.createObjectStore('seances', { keyPath: 'debut' });
        seances.createIndex('profil', 'profil');
        base.createObjectStore('reglages');
        base.createObjectStore('profils', { keyPath: 'id' });
        base.createObjectStore('groupes', { keyPath: 'id' });
      },
    });
    await ancienne.put('groupes', groupe);
    await ancienne.put('profils', lea);
    await ancienne.put('seances', seance(100, 2, 'lea'));
    await ancienne.put('reglages', planning, 'planning-lea');
    ancienne.close();

    const suivi = new Suivi();
    expect(await suivi.lireNotes('lea')).toEqual([]);
    expect(await suivi.lireGroupes()).toEqual([groupe]);
    expect(await suivi.lireProfils()).toEqual([lea]);
    expect(await suivi.lireSeances('lea')).toEqual([seance(100, 2, 'lea')]);
    expect(await suivi.lirePlanning('lea')).toEqual(planning);
  });

  it("modifie et supprime une note, et efface celles d'un enfant avec lui", async () => {
    const suivi = new Suivi();
    await suivi.ajouterProfil(profil('lea'));
    await suivi.enregistrerNote(note('n1', 'lea'));
    await suivi.enregistrerNote(note('n2', 'lea'));
    await suivi.enregistrerNote(note('n3', 'tom'));
    await suivi.enregistrerNote({ ...note('n1', 'lea'), texte: 'Corrigée.' });
    await suivi.supprimerNote('n2');
    expect(await suivi.lireNotes('lea')).toEqual([{ ...note('n1', 'lea'), texte: 'Corrigée.' }]);
    await suivi.supprimerProfil('lea');
    expect(await suivi.lireNotes()).toEqual([note('n3', 'tom')]);
  });
});
