import { Exercice, Mode, Niveau } from '../moteur/exercice';
import { BOITE_10, PLACES_DU_SAC } from './boite10';
import { CALCULS } from './calculs';
import { CHEMIN } from './chemin';
import { COLLIER } from './collier';
import { DIZAINES } from './dizaines';
import { MARCHAND } from './marchand';
import { PLUS } from './plus';

const TIRAGES = 200;

/** Vérifie de nombreuses questions de chaque niveau. */
const pourChaqueQuestion = <Q, R, N extends Niveau, M extends Mode>(
  exercice: Exercice<Q, R, N, M>,
  verifier: (question: Q, niveau: N) => void,
) => {
  for (const mode of exercice.modes) {
    for (const niveau of exercice.niveaux) {
      const suivante = exercice.creerGenerateur({ niveau, mode }, Math.random);
      for (let i = 0; i < TIRAGES; i++) verifier(suivante(), niveau);
    }
  }
};

describe('La boîte à 10', () => {
  it('le complément remplit la boîte et fait partie des choix', () => {
    pourChaqueQuestion(BOITE_10, (question, { taille }) => {
      expect(question.remplies + question.manque).toBe(taille);
      expect(question.manque).toBeGreaterThan(0);
      if (!question.choix) return;
      const justes = question.choix.filter((n) => BOITE_10.corriger(question, n).juste);
      expect(justes).toEqual([question.manque]);
    });
  });

  it('compléter une collection : trop de billes dans la réserve, et de la place pour toutes', () => {
    pourChaqueQuestion(BOITE_10, ({ remplies, manque, sac, choix }) => {
      expect(sac === null).toBe(choix !== null);
      if (!sac) return;
      expect(sac.reserve).toBeGreaterThan(manque);
      expect(remplies + sac.reserve).toBeLessThanOrEqual(PLACES_DU_SAC);
      expect(new Set(sac.places).size).toBe(PLACES_DU_SAC);
    });
  });
});

describe('Le marchand', () => {
  it("met toujours plus d'articles que demandé", () => {
    pourChaqueQuestion(MARCHAND, (question, { min, max }) => {
      expect(question.demande).toBeGreaterThanOrEqual(min);
      expect(question.demande).toBeLessThanOrEqual(max);
      expect(question.stock).toBeGreaterThan(question.demande);
      expect(MARCHAND.corriger(question, question.demande).juste).toBe(true);
      expect(MARCHAND.corriger(question, question.demande + 1).juste).toBe(false);
    });
  });
});

describe('Qui en a le plus ?', () => {
  it("respecte l'écart du niveau et accepte la plus grande quantité", () => {
    pourChaqueQuestion(PLUS, (question, { ecart, max }) => {
      const [a, b] = question.quantites;
      expect(Math.abs(a - b)).toBeGreaterThanOrEqual(ecart);
      expect(Math.max(a, b)).toBeLessThanOrEqual(max);
      expect(PLUS.corriger(question, Math.max(a, b)).juste).toBe(true);
      expect(PLUS.corriger(question, Math.min(a, b)).juste).toBe(false);
    });
  });
});

describe('Le collier de perles', () => {
  it('la perle suivante continue le motif', () => {
    pourChaqueQuestion(COLLIER, ({ perles, suivante, choix }, { motifs }) => {
      const suite = [...perles, suivante].map((perle) => perle.nom);
      const tailles = motifs.map((motif) => motif.length);
      const seRepete = tailles.some((t) => suite.every((nom, i) => i < t || nom === suite[i - t]));
      expect(seRepete).toBe(true);
      expect(choix).toContain(suivante);
      expect(new Set(choix).size).toBe(choix.length);
    });
  });
});

describe('Le chemin des nombres', () => {
  it('les nombres se suivent et restent dans les limites du niveau', () => {
    pourChaqueQuestion(CHEMIN, ({ suite, manquant, choix }, { max, premierVisible }) => {
      expect(suite.every((n, i) => i === 0 || n === suite[i - 1] + 1)).toBe(true);
      expect(suite[0]).toBeGreaterThanOrEqual(1);
      expect(suite.at(-1)).toBeLessThanOrEqual(max);
      expect(suite).toContain(manquant);
      if (premierVisible) expect(manquant).not.toBe(suite[0]);
      expect(choix).toContain(manquant);
    });
  });
});

describe('Additions et soustractions', () => {
  it('le calcul est juste, positif, et une seule réponse convient', () => {
    pourChaqueQuestion(CALCULS, (question, { max }) => {
      const { a, b, signe, resultat, cherche, choix, type } = question;
      expect(resultat).toBe(signe === '+' ? a + b : a - b);
      expect(Math.max(a, b, resultat)).toBeLessThanOrEqual(max);
      expect(resultat).toBeGreaterThan(0);
      expect(cherche).toBe(type === 'trou' ? b : resultat);
      if (type === 'trou') expect(signe).toBe('+');
      expect(new Set(choix).size).toBe(4);
      expect(choix.filter((n) => CALCULS.corriger(question, n).juste)).toEqual([cherche]);
    });
  });

  it("ne propose des soustractions qu'à partir du niveau moyen", () => {
    const signes = CALCULS.niveaux.map((n) => new Set(n.calculs.map((c) => c.signe)).size);
    expect(signes).toEqual([1, 2, 2]);
  });
});

describe('Dizaines et unités', () => {
  it('décompose le nombre et propose le piège des chiffres inversés', () => {
    pourChaqueQuestion(DIZAINES, (question, { max }) => {
      const { nombre, dizaines, unites, choix } = question;
      expect(dizaines * 10 + unites).toBe(nombre);
      expect(nombre).toBeLessThanOrEqual(max);
      expect(DIZAINES.corriger(question, nombre).juste).toBe(true);
      if (!choix) return;
      expect(new Set(choix).size).toBe(4);
      expect(choix).toContain(nombre);
      expect(choix).toContain(unites * 10 + dizaines);
    });
  });

  it('dit « une dizaine » et non « un dizaines »', () => {
    const question = { nombre: 11, dizaines: 1, unites: 1, choix: null };
    const dit = DIZAINES.corriger(question, 11).paroles.map((p) => p.texte);
    expect(dit.join(' ')).toBe('une dizaine et une unité ça fait onze');
  });
});
