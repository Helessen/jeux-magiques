import { Partie } from '../moteur/partie';
import { sonsProches } from './cartes-mots';
import { IMAGES_PAR_SERIE, LETTRE_SON, QuestionLettreSon } from './lettre-son';

const SERIES = 150;

/** Des séries entières, pour chaque niveau et chaque mode. */
const series = () =>
  LETTRE_SON.niveaux.flatMap((niveau) =>
    LETTRE_SON.modes.flatMap((mode) => {
      const suivante = LETTRE_SON.creerGenerateur({ niveau, mode }, Math.random);
      return Array.from({ length: SERIES }, () => ({
        niveau,
        mode,
        serie: Array.from({ length: IMAGES_PAR_SERIE }, suivante),
      }));
    }),
  );

const bonneBoite = (q: QuestionLettreSon) => {
  const bonnes = q.boites.filter((boite) => LETTRE_SON.corriger(q, boite).juste);
  expect(bonnes).toHaveLength(1);
  return bonnes[0];
};

describe('Lettre et son', () => {
  it('remplit toutes les boîtes en six images différentes', () => {
    for (const { niveau, serie } of series()) {
      expect(serie[0].boites.every((boite) => boite.images.length === 0)).toBe(true);
      expect(new Set(serie.map((q) => q.image)).size).toBe(IMAGES_PAR_SERIE);
      expect(serie[0].boites).toHaveLength(niveau.nbBoites);
      expect(new Set(serie[0].boites.map((b) => b.lettre)).size).toBe(niveau.nbBoites);
      expect(serie.filter((q) => q.finitLaBoite)).toHaveLength(niveau.nbBoites);
      expect(serie.map((q) => LETTRE_SON.serieEnCours!(q)).indexOf(false)).toBe(5);
      serie.slice(1).forEach((q, i) => {
        const avant = serie[i];
        const boite = q.boites.find((b) => b.lettre === bonneBoite(avant).lettre)!;
        expect(boite.images).toContain(avant.image);
        expect(boite.remplie).toBe(avant.finitLaBoite);
      });
    }
  });

  it('met deux sons proches côte à côte au niveau difficile, et jamais avant', () => {
    for (const { niveau, serie } of series()) {
      const sons = serie[0].boites.map((b) => b.lettre.toLowerCase());
      const proches = sons.some((a) => sons.some((b) => sonsProches(a, b)));
      expect(proches).toBe(niveau.sonsProches);
    }
  });

  it("annonce la lettre quand la boîte est remplie, seulement à l'oreille", () => {
    for (const { mode, serie } of series()) {
      for (const q of serie) {
        const { paroles } = LETTRE_SON.corriger(q, bonneBoite(q));
        const annonce = paroles.some((p) => p.cle === 'ce-son-secrit');
        expect(annonce).toBe(q.finitLaBoite && !mode.avecLettres);
      }
    }
  });

  it("demande d'écouter les boîtes au début d'une série, seulement à l'oreille", () => {
    for (const { mode, serie } of series()) {
      for (const q of serie.slice(1)) expect(LETTRE_SON.preparation!(q)).toBeNull();
      if (mode.avecLettres) expect(serie[0].aEcouter).toBe(false);
    }
    const [niveau] = LETTRE_SON.niveaux;
    const [mode] = LETTRE_SON.modes;
    const premiere = LETTRE_SON.creerGenerateur({ niveau, mode }, Math.random)();
    expect(LETTRE_SON.preparation!(premiere)).not.toBeNull();
  });

  it('attend la fin de la série pour changer de niveau', () => {
    const [niveau] = LETTRE_SON.niveaux;
    const partie = new Partie(
      LETTRE_SON,
      { niveau, mode: LETTRE_SON.modes[0] },
      { adaptatif: true },
    );
    for (let i = 0; i < LETTRE_SON.nbQuestions; i++) {
      if (i > 0) partie.questionSuivante();
      expect(partie.question.rang).toBe(i % IMAGES_PAR_SERIE);
      expect(partie.question.boites).toHaveLength(i < IMAGES_PAR_SERIE ? 2 : 3);
      partie.repondre(bonneBoite(partie.question));
    }
    expect(partie.terminee).toBe(true);
  });

  it('révise une lettre difficile au début d’une série, puis continue cette série', () => {
    const [, niveau] = LETTRE_SON.niveaux;
    const [mode] = LETTRE_SON.modes;
    const partie = new Partie(LETTRE_SON, { niveau, mode }, { aRevoir: ['la lettre F'] });
    const questions: QuestionLettreSon[] = [];
    for (let i = 0; i < LETTRE_SON.nbQuestions; i++) {
      if (i > 0) partie.questionSuivante();
      questions.push(partie.question);
      partie.repondre(bonneBoite(partie.question));
    }
    expect(questions.map((q) => q.rang)).toEqual([0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]);
    expect(LETTRE_SON.notion(questions[6])).toBe('la lettre F');
    const lettres = questions.slice(6).map((q) => q.boites.map((b) => b.lettre).join());
    expect(new Set(lettres).size).toBe(1);
  });
});
