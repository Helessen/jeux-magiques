import { Seance } from './seance';
import { compter, compterParJeu, pourcentage, trouverDifficultes } from './statistiques';

/** Une séance décrite par ses questions : [notion, erreurs]. */
const seance = (exercice: string, questions: [string, number][], mode: string | null = null) =>
  ({
    debut: 0,
    exercice,
    mode,
    niveau: 'Facile',
    nbQuestions: 10,
    resultats: questions.map(([notion, erreurs]) => ({ notion, erreurs, duree: 1000 })),
  }) satisfies Seance;

const SEUILS = { travailler: 0.5, aisance: 0.7 };

describe('compter', () => {
  it('ne compte comme réussies que les questions sans erreur', () => {
    const total = compter([
      seance('a', [
        ['x', 0],
        ['y', 2],
      ]),
      seance('b', [['z', 0]]),
    ]);
    expect(total).toEqual({ questions: 3, reussies: 2, duree: 3000 });
    expect(pourcentage(total)).toBe('67 %');
  });

  it('supporte une période sans activité', () => {
    expect(pourcentage(compter([]))).toBe('0 %');
  });
});

describe('compterParJeu', () => {
  it('sépare les modes et commence par le jeu le moins réussi', () => {
    const jeux = compterParJeu([
      seance('sons', [['x', 0]], 'début'),
      seance('sons', [['x', 1]], 'rimes'),
      seance('sons', [['y', 0]], 'début'),
    ]);
    expect(jeux.map((j) => [j.mode, j.parties, j.questions])).toEqual([
      ['rimes', 1, 1],
      ['début', 2, 2],
    ]);
  });
});

describe('trouverDifficultes', () => {
  it('signale les notions souvent ratées, sur plusieurs parties', () => {
    const difficultes = trouverDifficultes(
      [
        seance('lettres', [
          ['B', 1],
          ['A', 0],
        ]),
        seance('lettres', [
          ['B', 2],
          ['A', 0],
          ['B', 0],
          ['A', 0],
        ]),
      ],
      SEUILS,
    );
    expect(difficultes).toEqual([
      { exercice: 'lettres', mode: null, notion: 'B', questions: 3, reussies: 1 },
    ]);
  });

  it('ne conclut rien sur une notion trop peu vue', () => {
    expect(
      trouverDifficultes(
        [
          seance('lettres', [
            ['B', 1],
            ['B', 1],
          ]),
        ],
        SEUILS,
      ),
    ).toEqual([]);
  });

  it('ne mélange pas deux jeux qui parlent de la même notion', () => {
    const seances = [
      seance('a', [
        ['7', 1],
        ['7', 1],
      ]),
      seance('b', [['7', 1]]),
    ];
    expect(trouverDifficultes(seances, SEUILS)).toEqual([]);
  });
});
