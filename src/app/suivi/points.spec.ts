import { bilanParDomaine, jeuxATravailler, JeuSuivi } from './points';
import { basesARevoir } from './bases';
import { calculerEvolution } from './evolution';
import { proposerPlanning } from './proposition';
import { Seance } from './seance';
import { seuilsDe } from './seuils';

const niveaux = [{ nom: 'Facile' }, { nom: 'Difficile' }];
const jeu = (id: string, categorie: JeuSuivi['categorie']): JeuSuivi => ({
  id,
  categorie,
  niveaux,
});
const JEUX = [
  jeu('lettres', 'lecture'),
  jeu('syllabes', 'lecture'),
  jeu('imagier', 'lecture'),
  jeu('dés', 'maths'),
  jeu('marchand', 'maths'),
  jeu('chemin', 'maths'),
];

/** Les repères dépendent de la date : ici, ceux de la fin de l'année scolaire. */
const MAI = seuilsDe(new Date(2027, 4, 10));

let debut = 0;
/** Une partie de dix questions, dont certaines trouvées du premier coup. */
const partie = (exercice: string, reussies: number, plus: Partial<Seance> = {}): Seance => ({
  debut: debut++,
  exercice,
  mode: null,
  niveau: 'Facile',
  automatique: true,
  nbQuestions: 10,
  resultats: Array.from({ length: 10 }, (_, i) => ({
    notion: 'x',
    erreurs: i < reussies ? 0 : 1,
    duree: 1000,
  })),
  ...plus,
});

const etats = (seances: Seance[]) => bilanParDomaine(seances, JEUX, MAI).map((b) => b.etat);

describe('Points à travailler', () => {
  it('distingue la lecture des mathématiques', () => {
    const seances = [
      ...[9, 10, 9].map((n) => partie('lettres', n)),
      ...[4, 5].map((n) => partie('marchand', n)),
      partie('dés', 9),
    ];
    const [lecture, maths] = bilanParDomaine(seances, JEUX, MAI);
    expect(lecture.etat).toBe('a-l-aise');
    expect(maths.etat).toBe('a-travailler');
    expect(maths.compte).toMatchObject({ questions: 30, reussies: 18 });
    expect(jeuxATravailler(maths).map((j) => j.id)).toEqual(['marchand']);
  });

  it('ne conclut rien avant trois parties et vingt questions', () => {
    expect(etats([])).toEqual(['inconnu', 'inconnu']);
    expect(etats([partie('dés', 0), partie('dés', 0)])).toEqual(['inconnu', 'inconnu']);
    const courtes = [1, 2, 3].map(() => {
      const p = partie('dés', 0);
      return { ...p, resultats: p.resultats.slice(0, 2) };
    });
    expect(etats(courtes)).toEqual(['inconnu', 'inconnu']);
  });

  it('ne prend pas pour une difficulté les erreurs au plus haut niveau atteint tout seul', () => {
    const auSommet = { niveau: 'Difficile' };
    const seances = [5, 5, 5].map((n) => partie('dés', n, auSommet));
    expect(etats(seances)[1]).toBe('a-l-aise');
    // Mais si l'adulte a imposé ce niveau, elles comptent
    const imposees = [5, 5, 5].map((n) => partie('dés', n, { ...auSommet, automatique: false }));
    expect(etats(imposees)[1]).toBe('a-travailler');
  });

  it('arrête le plus haut niveau à celui de la classe', () => {
    const chemin: JeuSuivi = {
      ...jeu('chemin', 'maths'),
      niveaux: [{ nom: 'Facile' }, { nom: 'Moyen' }, { nom: 'Difficile', classes: ['CP'] }],
    };
    const seances = [5, 5, 5].map((n) => partie('chemin', n, { niveau: 'Moyen' }));
    const etat = (classe: 'GS' | 'CP') => bilanParDomaine(seances, [chemin], MAI, classe)[1].etat;
    expect(etat('GS')).toBe('a-l-aise');
    expect(etat('CP')).toBe('a-travailler');
  });
});

describe('Planning proposé', () => {
  const enDifficulte = [
    ...[9, 10, 9].map((n) => partie('lettres', n)),
    ...[4, 5].map((n) => partie('marchand', n)),
    partie('dés', 9),
  ];
  const proposer = (seances: Seance[], classe: 'PS' | 'GS' = 'GS', jeux = JEUX) =>
    proposerPlanning(bilanParDomaine(seances, JEUX, MAI), jeux, classe);

  it('fait travailler ce qui est difficile, et finit par un jeu réussi', () => {
    const { planning, travail, plaisir } = proposer(enDifficulte)!;
    expect(travail[0]).toBe('marchand');
    // Le reste vient du même domaine
    expect(travail).toEqual(['marchand', 'chemin', 'dés']);
    expect(plaisir).toEqual(['lettres']);
    for (const jeux of planning.slice(0, 5)) {
      expect(new Set(jeux).size).toBe(3);
      expect(plaisir).toContain(jeux.at(-1));
    }
    expect(planning.slice(5)).toEqual([[], []]);
    expect(planning.filter((jeux) => jeux.includes('marchand')).length).toBeGreaterThanOrEqual(3);
  });

  it('propose des séances plus courtes en petite section', () => {
    const { planning } = proposer(enDifficulte, 'PS')!;
    expect(planning.map((jeux) => jeux.length)).toEqual([2, 2, 2, 2, 2, 0, 0]);
  });

  it("ne propose que les jeux de la classe de l'enfant", () => {
    const jeux = JEUX.filter((j) => j.id !== 'marchand');
    expect(proposer(enDifficulte, 'GS', jeux)!.planning.flat()).not.toContain('marchand');
  });

  it("ne propose rien tant que l'enfant n'a pas assez joué", () => {
    expect(proposer([partie('dés', 2)])).toBeNull();
  });
});

describe('Bases à revoir', () => {
  const JOUR = 86_400_000;
  const jeux: JeuSuivi[] = [
    { ...jeu('marchand', 'maths'), classes: ['GS'] },
    { ...jeu('combien', 'maths'), classes: ['MS', 'GS'] },
    { ...jeu('petits-nombres', 'maths'), classes: ['PS', 'MS'] },
  ];
  const difficiles = [0, 1, 2].map((i) => partie('marchand', 4, { debut: i * JOUR }));
  const bases = (seances: Seance[], classe?: 'MS' | 'GS') =>
    basesARevoir(bilanParDomaine(seances, jeux, MAI), jeux, classe);

  it("propose un jeu de l'année précédente quand la difficulté dure", () => {
    const attendu = [{ jeu: 'marchand', base: 'combien' }];
    expect(bases(difficiles, 'GS')).toEqual(attendu);
    expect(bases(difficiles)).toEqual(attendu);
  });

  it('attend plusieurs jours, et oublie une difficulté dépassée', () => {
    expect(bases(difficiles.slice(0, 2), 'GS')).toEqual([]);
    expect(
      bases(
        difficiles.map((s) => ({ ...s, debut: 0 })),
        'GS',
      ),
    ).toEqual([]);
    const progres = [3, 4, 5].map((i) => partie('marchand', 8, { debut: i * JOUR }));
    expect(bases([...difficiles, ...progres], 'GS')).toEqual([]);
  });

  it("passe à la base suivante si l'enfant est déjà à l'aise avec la première", () => {
    const seances = [...difficiles, partie('combien', 10)];
    expect(bases(seances, 'GS')).toEqual([{ jeu: 'marchand', base: 'petits-nombres' }]);
  });

  it('place la base avant le jeu difficile dans le planning proposé', () => {
    const bilans = bilanParDomaine(difficiles, jeux, MAI);
    const deGS = jeux.filter((j) => j.classes!.includes('GS'));
    const revisions = [{ jeu: 'marchand', base: 'petits-nombres' }];
    const proposition = proposerPlanning(bilans, deGS, 'GS', revisions)!;
    expect(proposition.planning[0].slice(0, 2)).toEqual(['petits-nombres', 'marchand']);
  });
});

describe('Évolution', () => {
  const mardi = new Date(2026, 11, 29);
  const ilYA = (semaines: number) => new Date(2026, 11, 29 - 7 * semaines, 10).getTime();

  it('donne la réussite de chaque semaine, sans rien inventer pour une semaine vide', () => {
    const seances = [partie('dés', 4, { debut: ilYA(3) }), partie('dés', 9, { debut: ilYA(0) })];
    const { domaines } = calculerEvolution(seances, JEUX, mardi);
    expect(domaines.maths.map((s) => s.reussite)).toEqual([0.4, null, null, 0.9]);
    expect(domaines.lecture.every((s) => s.reussite === null)).toBe(true);
  });

  it('ne garde que les douze dernières semaines', () => {
    const { domaines } = calculerEvolution([partie('dés', 4, { debut: ilYA(40) })], JEUX, mardi);
    expect(domaines.maths).toHaveLength(12);
  });

  it('voit un progrès quand le niveau monte, même si la réussite baisse', () => {
    const tendance = (scores: number[], niveaux: string[]) =>
      calculerEvolution(
        scores.map((n, i) => partie('dés', n, { niveau: niveaux[i], debut: i })),
        JEUX,
        mardi,
      ).jeux.map((j) => j.tendance);
    const facile = ['Facile', 'Facile', 'Facile', 'Facile'];
    expect(tendance([9, 9, 6, 6], ['Facile', 'Facile', 'Difficile', 'Difficile'])).toEqual([
      'progresse',
    ]);
    expect(tendance([5, 5, 6, 6], facile)).toEqual(['progresse']);
    expect(tendance([6, 6, 6, 6], facile)).toEqual(['stable']);
    expect(tendance([8, 8, 6, 6], facile)).toEqual(['difficile']);
    expect(tendance([8, 8, 6], facile)).toEqual([]);
  });
});
