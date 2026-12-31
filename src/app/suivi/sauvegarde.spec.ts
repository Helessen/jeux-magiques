import { PERSONNAGE_DE_DEPART } from '../chateau/personnage';
import { Groupe } from './groupe';
import { Note } from './note';
import { basculer, PLANNING_VIDE } from './planning';
import { Profil } from './profil';
import {
  Ajouts,
  AUTRES_ENFANTS,
  Existant,
  homonymes,
  lireSauvegarde,
  preparerImport,
  Sauvegarde,
} from './sauvegarde';
import { Seance } from './seance';

const profil = (id: string, prenom = 'Tom', groupe?: string): Profil => ({
  id,
  prenom,
  emoji: '🐱',
  ...(groupe && { groupe }),
});
const seance = (debut: number, profil: string, trouvees = 1): Seance => ({
  debut,
  profil,
  exercice: 'plus',
  mode: null,
  niveau: 'Facile',
  nbQuestions: 10,
  resultats: Array.from({ length: trouvees }, () => ({ notion: '1+1', erreurs: 0, duree: 5 })),
});
const note = (id: string, profil: string, plus: Partial<Note> = {}): Note => ({
  id,
  profil,
  date: '2026-12-01',
  texte: 'Compte seul.',
  creee: 10,
  ...plus,
});
const planning = basculer(PLANNING_VIDE, 0, 'plus');
const CP: Groupe = { id: 'cp', nom: 'CP 2026', expiration: '2027-08-31' };
const fichier: Sauvegarde = {
  date: 1000,
  groupe: CP,
  enfants: [
    {
      profil: profil('t1'),
      planning,
      seances: [seance(100, 't1', 3)],
      notes: [note('n1', 't1')],
    },
  ],
};

const VIDE: Existant = {
  groupes: [],
  profils: [],
  seances: [],
  notes: [],
  plannings: new Map(),
  chateaux: new Map(),
};
const options = { maintenant: new Date(2027, 0, 1), creerId: () => 'nouveau' };

describe('lireSauvegarde', () => {
  it('relit ce qui a été écrit', () => {
    expect(lireSauvegarde(JSON.stringify(fichier))).toEqual(fichier);
  });

  it("garde les réglages de l'enfant", () => {
    const reglee = { ...profil('t1'), seulementPrevus: true, chateau: true };
    const copie = { ...fichier, enfants: [{ ...fichier.enfants[0], profil: reglee }] };
    expect(lireSauvegarde(JSON.stringify(copie)).enfants[0].profil).toEqual(reglee);
  });

  it('refuse un contenu incomplet, et ignore ce que cette version ne connaît pas', () => {
    const [enfant] = fichier.enfants;
    const lire = (change: object) =>
      lireSauvegarde(JSON.stringify({ ...fichier, enfants: [{ ...enfant, ...change }] }));
    expect(() => lire({ planning: [[]] })).toThrow('abîmé');
    expect(() => lire({ seances: [{ debut: 'hier' }] })).toThrow('abîmé');
    expect(() => lire({ profil: { id: 'x', prenom: '<b>' } })).toThrow('abîmé');
    expect(() => lireSauvegarde('[]')).toThrow('abîmé');
    expect(() => lire({ notes: [note('n', 't1', { date: '2026-02-31' })] })).toThrow('abîmé');
    // Un fichier exporté avant l'arrivée des notes
    expect(lire({ notes: undefined }).enfants[0].notes).toEqual([]);
    const lu = lire({ profil: { ...profil('t1'), emoji: '🛸', classe: 'CE9' } });
    expect(lu.enfants[0].profil).toEqual(profil('t1'));
  });
});

describe('preparerImport', () => {
  const appliquer = (avant: Existant, ajouts: Ajouts): Existant => {
    const remplacer = <T>(liste: readonly T[], neufs: T[], cle: (t: T) => unknown) => [
      ...new Map([...liste, ...neufs].map((t) => [cle(t), t])).values(),
    ];
    return {
      groupes: remplacer(avant.groupes, ajouts.groupes, (g) => g.id),
      profils: remplacer(avant.profils, ajouts.profils, (p) => p.id),
      seances: remplacer(avant.seances, ajouts.seances, (s) => s.debut),
      notes: remplacer(avant.notes, ajouts.notes, (n) => n.id),
      plannings: new Map([...avant.plannings, ...ajouts.plannings]),
      chateaux: new Map([...avant.chateaux, ...ajouts.chateaux]),
    };
  };

  it('reprend tout sur un appareil vide, et ne change rien la deuxième fois', () => {
    const apres = appliquer(VIDE, preparerImport(fichier, VIDE, options));
    expect(apres).toEqual({
      groupes: [CP],
      profils: [profil('t1', 'Tom', 'cp')],
      seances: [seance(100, 't1', 3)],
      notes: [note('n1', 't1')],
      plannings: new Map([['t1', planning]]),
      chateaux: new Map(),
    });
    expect(appliquer(apres, preparerImport(fichier, apres, options))).toEqual(apres);
  });

  it("garde la fiche et les parties d'un enfant déjà présent, et ajoute celles qui manquent", () => {
    const autrePlanning = basculer(PLANNING_VIDE, 3, 'lettres');
    const ici: Existant = {
      groupes: [CP],
      profils: [profil('t1', 'Thomas', 'cp')],
      seances: [seance(100, 't1', 5), seance(300, 't1')],
      notes: [note('n1', 't1'), note('n2', 't1', { modifiee: 30 })],
      plannings: new Map([['t1', autrePlanning]]),
      chateaux: new Map(),
    };
    const deux = {
      ...fichier,
      enfants: [
        {
          ...fichier.enfants[0],
          seances: [seance(100, 't1'), seance(200, 't1')],
          notes: [
            note('n1', 't1', { texte: 'Corrigée.', modifiee: 20 }),
            note('n2', 't1', { texte: 'Plus ancienne.', modifiee: 20 }),
            note('n3', 't1'),
          ],
        },
      ],
    };
    expect(preparerImport(deux, ici, options)).toEqual({
      groupes: [],
      profils: [],
      plannings: new Map(),
      chateaux: new Map(),
      seances: [seance(200, 't1')],
      notes: [note('n1', 't1', { texte: 'Corrigée.', modifiee: 20 }), note('n3', 't1')],
    });
  });

  it("n'écrase pas la partie d'un autre enfant commencée au même instant", () => {
    const ici = { ...VIDE, groupes: [CP], seances: [seance(100, 'zoe')] };
    const { seances } = preparerImport(fichier, ici, options);
    expect(seances).toEqual([seance(101, 't1', 3)]);
    const apres = appliquer(ici, preparerImport(fichier, ici, options));
    expect(preparerImport(fichier, apres, options).seances).toEqual([]);
  });

  it('garde visibles les enfants qui étaient là sans groupe', () => {
    const ici = { ...VIDE, profils: [profil('lea', 'Léa')] };
    const { groupes, profils } = preparerImport(fichier, ici, options);
    expect(groupes).toEqual([CP, { id: 'nouveau', nom: AUTRES_ENFANTS }]);
    expect(profils).toEqual([profil('t1', 'Tom', 'cp'), profil('lea', 'Léa', 'nouveau')]);
  });

  it('retrouve un groupe du même nom, et ne reprend pas une date déjà passée', () => {
    const ici = { ...VIDE, groupes: [{ id: 'autre', nom: 'cp 2026' }] };
    const ajouts = preparerImport(fichier, ici, options);
    expect(ajouts.groupes).toEqual([]);
    expect(ajouts.profils[0].groupe).toBe('autre');

    const tard = { ...options, maintenant: new Date(2027, 7, 31) };
    expect(preparerImport(fichier, VIDE, tard).groupes).toEqual([{ id: 'cp', nom: 'CP 2026' }]);
  });

  it("réunit deux fiches du même nom si le parent l'a demandé", () => {
    const ici = { ...VIDE, profils: [profil('t2', 'tom')], seances: [seance(50, 't2')] };
    const seul = { ...fichier, groupe: undefined };
    const paires = homonymes(seul, ici, undefined);
    expect(paires).toEqual(new Map([['t1', ici.profils[0]]]));
    const ajouts = preparerImport(seul, ici, { ...options, reunis: paires });
    expect(ajouts.profils).toEqual([]);
    expect(ajouts.seances).toEqual([seance(100, 't2', 3)]);
    expect(ajouts.notes).toEqual([note('n1', 't2')]);
    expect(ajouts.plannings.get('t2')).toEqual(planning);

    // Deux Tom sur l'appareil : on ne sait pas lequel choisir
    const deuxTom = { ...ici, profils: [...ici.profils, profil('t3')] };
    expect(homonymes(seul, deuxTom, undefined).size).toBe(0);
  });

  it("garde l'histoire du château la plus avancée, et ignore une histoire abîmée", () => {
    const histoire = (atteinte: number) => ({
      personnage: PERSONNAGE_DE_DEPART,
      difficulte: 1 as const,
      atteinte,
      resultats: { prenom: [{ notion: 'écrire Tom', erreurs: 0, aide: false }] },
    });
    const avec = (chateau: unknown) =>
      lireSauvegarde(JSON.stringify({ ...fichier, enfants: [{ ...fichier.enfants[0], chateau }] }));
    const importer = (chateau: unknown, ici: Existant) =>
      preparerImport(avec(chateau), ici, options).chateaux;
    expect(importer(histoire(4), VIDE).get('t1')).toEqual(histoire(4));
    const ici = {
      ...VIDE,
      groupes: [CP],
      profils: [profil('t1', 'Tom', 'cp')],
      chateaux: new Map([['t1', histoire(6)]]),
    };
    expect(importer(histoire(4), ici).size).toBe(0);
    expect(importer(histoire(9), ici).get('t1')?.atteinte).toBe(9);
    const abimee = { ...histoire(2), personnage: { ...PERSONNAGE_DE_DEPART, tenue: 99 } };
    expect(avec(abimee).enfants[0].chateau).toBeUndefined();
  });
});
