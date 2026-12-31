import { Exercice, MODE_UNIQUE } from './exercice';
import { Partie } from './partie';

/** Un exercice minuscule : le moteur doit fonctionner sans connaître les vrais jeux. */
const DOUBLE: Exercice<number, number> = {
  id: 'double',
  titre: 'Le double',
  emoji: '✌️',
  categorie: 'maths',
  aide: '',
  nbQuestions: 4,
  paroles: [],
  niveaux: [{ nom: 'Unique' }],
  modes: [MODE_UNIQUE],
  creerGenerateur: () => {
    let n = 0;
    return () => ++n;
  },
  consigne: (n) => ({ ecrite: `Le double de ${n} ?`, parlee: [] }),
  notion: (n) => `le double de ${n}`,
  corriger: (n, reponse) => ({ juste: reponse === n * 2, paroles: [] }),
};

const REGLAGES = { niveau: DOUBLE.niveaux[0], mode: MODE_UNIQUE };
const nouvellePartie = () => new Partie(DOUBLE, REGLAGES, { hasard: () => 0 });

/** Joue toute la partie en se trompant une fois sur les premières questions. */
const jouer = (questionsRatees: number) => {
  const partie = nouvellePartie();
  for (let i = 0; i < DOUBLE.nbQuestions; i++) {
    if (i > 0) partie.questionSuivante();
    if (i < questionsRatees) partie.repondre(-1);
    partie.repondre(partie.question * 2);
  }
  return partie;
};

describe('Partie', () => {
  it('donne un point quand la réponse est trouvée du premier coup', () => {
    const partie = nouvellePartie();
    expect(partie.repondre(2).juste).toBe(true);
    expect(partie.score).toBe(1);
  });

  it('laisse réessayer après une erreur, mais sans donner le point', () => {
    const partie = nouvellePartie();
    expect(partie.repondre(3).juste).toBe(false);
    expect(partie.question).toBe(1);
    expect(partie.repondre(2).juste).toBe(true);
    expect(partie.score).toBe(0);
    expect(partie.resultats).toEqual([{ notion: 'le double de 1', erreurs: 1 }]);
  });

  it('félicite après une bonne réponse', () => {
    expect(nouvellePartie().repondre(2).paroles[0].texte).toBe('Bravo !');
  });

  it("garde le numéro de la question pendant le « bravo », puis l'augmente", () => {
    const partie = nouvellePartie();
    partie.repondre(2);
    expect(partie.numero).toBe(0);
    partie.questionSuivante();
    expect(partie.numero).toBe(1);
    expect(partie.question).toBe(2);
  });

  it('refuse de compter deux fois la même question ou de la passer', () => {
    const partie = nouvellePartie();
    expect(() => partie.questionSuivante()).toThrow();
    partie.repondre(2);
    expect(() => partie.repondre(2)).toThrow();
  });

  it('se termine après la dernière question', () => {
    const partie = jouer(0);
    expect(partie.terminee).toBe(true);
    expect(() => partie.questionSuivante()).toThrow();
  });

  it('suit le nombre de questions du mode quand il en donne un', () => {
    const partie = new Partie(DOUBLE, { ...REGLAGES, mode: { nom: 'Court', nbQuestions: 1 } });
    partie.repondre(2);
    expect(partie.terminee).toBe(true);
    expect(partie.bilan().total).toBe(1);
  });

  it.each([
    [0, 4, 'Super champion !'],
    [2, 2, 'Bien joué !'],
    [3, 1, 'Continue, tu progresses !'],
  ])('adapte le bilan : %i question(s) ratée(s)', (ratees, score, message) => {
    expect(jouer(ratees).bilan()).toMatchObject({ score, total: 4, message });
  });

  describe('avec plusieurs niveaux', () => {
    const NIVEAUX = [
      { nom: 'Facile', base: 0 },
      { nom: 'Difficile', base: 100 },
    ];
    /** Au niveau difficile, les nombres commencent à 101. */
    const DEUX_NIVEAUX: Exercice<number, number, (typeof NIVEAUX)[number]> = {
      ...DOUBLE,
      nbQuestions: 8,
      niveaux: NIVEAUX,
      creerGenerateur: ({ niveau: { base } }) => {
        let n = base;
        return () => (n = base + ((n - base) % 9) + 1);
      },
    };
    const reglages = { niveau: NIVEAUX[0], mode: MODE_UNIQUE };
    const reussir = (partie: Partie<number, number, (typeof NIVEAUX)[number]>) => {
      partie.repondre(partie.question * 2);
      partie.questionSuivante();
    };

    it('monte de niveau après trois réussites en mode adaptatif', () => {
      const partie = new Partie(DEUX_NIVEAUX, reglages, { adaptatif: true });
      for (let i = 0; i < 3; i++) reussir(partie);
      expect(partie.niveau.nom).toBe('Difficile');
      expect(partie.question).toBeGreaterThan(100);
    });

    it('garde le niveau choisi sinon', () => {
      const partie = new Partie(DEUX_NIVEAUX, reglages);
      for (let i = 0; i < 5; i++) reussir(partie);
      expect(partie.niveau.nom).toBe('Facile');
    });

    it('intercale les notions à revoir, et saute celles du mauvais niveau', () => {
      const aRevoir = ['le double de 104', 'le double de 7', 'le double de 5'];
      const partie = new Partie(DEUX_NIVEAUX, reglages, { aRevoir });
      const questions = [partie.question];
      for (let i = 0; i < 5; i++) {
        reussir(partie);
        questions.push(partie.question);
      }
      expect(questions).toEqual([1, 7, 2, 5, 3, 4]);
    });
  });
});
