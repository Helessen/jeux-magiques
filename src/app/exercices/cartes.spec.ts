import { Carte, QuestionCartes } from '../moteur/cartes';
import { Exercice, Mode, Niveau } from '../moteur/exercice';
import { IMAGIER } from './imagier';
import { LETTRES } from './lettres';
import { MOTS } from '../donnees/mots';
import { debutSimple, memePremiereSyllabe } from '../donnees/premier-son';
import { SON_DEBUT } from './son-debut';

/** Produit des questions pour chaque combinaison de niveau et de mode. */
const questions = <Q, R, N extends Niveau, M extends Mode>(exercice: Exercice<Q, R, N, M>) =>
  exercice.niveaux.flatMap((niveau) =>
    exercice.modes.flatMap((mode) => {
      const suivante = exercice.creerGenerateur({ niveau, mode }, Math.random);
      return Array.from({ length: 150 }, () => ({ niveau, mode, question: suivante() }));
    }),
  );

describe('Jeux à cartes', () => {
  const jeux: Exercice<QuestionCartes, Carte>[] = [LETTRES, SON_DEBUT, IMAGIER];

  it.each(jeux)('$titre : une seule bonne carte, et aucune en double', (jeu) => {
    for (const { question } of questions(jeu)) {
      const justes = question.cartes.filter((carte) => jeu.corriger(question, carte).juste);
      expect(justes).toEqual([question.bonne]);
      const affichages = question.cartes.map((carte) => carte.affichage);
      expect(new Set(affichages).size).toBe(affichages.length);
    }
  });

  it('propose le nombre de cartes du niveau', () => {
    for (const { niveau, question } of questions(LETTRES)) {
      expect(question.cartes).toHaveLength(niveau.nbCartes);
    }
    for (const { niveau, question } of questions(IMAGIER)) {
      expect(question.cartes).toHaveLength(niveau.nbCartes);
    }
  });
});

describe('Les lettres', () => {
  it('ne montre pas la lettre à trouver en mode écoute', () => {
    for (const { mode, question } of questions(LETTRES)) {
      expect(question.modele === null).toBe(mode.type === 'ecoute');
    }
  });
});

describe('Le son du début', () => {
  it('seule la bonne image partage le son de la référence', () => {
    for (const { mode, question } of questions(SON_DEBUT)) {
      const son = question.reference[mode.position];
      const pareilles = question.cartes.filter((carte) => carte.mot[mode.position] === son);
      expect(pareilles).toEqual([question.bonne]);
      expect(question.bonne.mot).not.toBe(question.reference);
    }
  });
});

describe('Les premiers sons', () => {
  const mot = (nom: string) => MOTS.find((m) => m.mot === nom)!;

  it('reconnaît une même première syllabe, même écrite autrement', () => {
    const paires = 'chapeau chat, bateau ballon, pain pinceau, cadeau canard, kangourou camion';
    const pareils = paires.split(', ').map((paire) => {
      const [a, b] = paire.split(' ');
      return memePremiereSyllabe(mot(a), mot(b));
    });
    expect(pareils).toEqual([true, true, true, true, false]);
    expect(memePremiereSyllabe(mot('chat'), mot('chien'))).toBe(false);
    expect(memePremiereSyllabe(mot('papillon'), mot('panda'))).toBe(false);
  });

  it("n'accepte qu'une consonne suivie d'une voyelle", () => {
    const refuses = MOTS.filter((m) => !debutSimple(m)).map((m) => m.mot);
    expect(refuses).toEqual(
      expect.arrayContaining(['crocodile', 'fleur', 'clé', 'train', 'glace', 'éléphant']),
    );
    for (const nom of ['chat', 'guitare', 'pied', 'kiwi']) expect(refuses).not.toContain(nom);
  });

  it("l'exemple et la réponse n'ont jamais la même première syllabe", () => {
    const debuts = questions(SON_DEBUT).filter(({ mode }) => mode.position === 'debut');
    for (const { question } of debuts) {
      expect(memePremiereSyllabe(question.reference, question.bonne.mot)).toBe(false);
      expect(debutSimple(question.reference)).toBe(true);
      expect(question.cartes.every((carte) => debutSimple(carte.mot))).toBe(true);
    }
  });
});

describe("L'imagier", () => {
  it("l'intrus est la seule image d'une autre famille", () => {
    const intrus = questions(IMAGIER).filter(({ mode }) => mode.type === 'intrus');
    for (const { question } of intrus) {
      const autres = question.cartes.filter((carte) => carte.mot.theme !== question.famille);
      expect(autres).toEqual([question.bonne]);
    }
  });
});
