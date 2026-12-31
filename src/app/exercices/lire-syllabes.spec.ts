import { MOTS_DEBUT } from '../donnees/syllabes';
import { slug } from '../moteur/texte';
import { LIRE_SYLLABES, QuestionAssembler, QuestionChoisir } from './lire-syllabes';

const [ECOUTE, ASSEMBLE, IMAGE] = LIRE_SYLLABES.modes;

const questions = (mode: (typeof LIRE_SYLLABES.modes)[number]) =>
  LIRE_SYLLABES.niveaux.flatMap((niveau) => {
    const suivante = LIRE_SYLLABES.creerGenerateur({ niveau, mode }, Math.random);
    return Array.from({ length: 200 }, () => ({ niveau, question: suivante() }));
  });

describe('Lire des syllabes', () => {
  it.each([ECOUTE, IMAGE])('$nom : une seule bonne carte, et aucune en double', (mode) => {
    for (const { niveau, question } of questions(mode)) {
      const { cartes, bonne } = question as QuestionChoisir;
      expect(new Set(cartes.map((c) => c.affichage)).size).toBe(niveau.nbCartes);
      expect(cartes.filter((c) => LIRE_SYLLABES.corriger(question, c).juste)).toEqual([bonne]);
    }
  });

  it('assemble avec les deux bonnes lettres et des intrus, sans doublon', () => {
    for (const { question } of questions(ASSEMBLE)) {
      const { tuiles, syllabe } = question as QuestionAssembler;
      expect(tuiles).toContain(syllabe.consonne);
      expect(tuiles).toContain(syllabe.voyelle);
      expect(tuiles.length).toBeGreaterThanOrEqual(4);
      expect(new Set(tuiles).size).toBe(tuiles.length);
      expect(LIRE_SYLLABES.corriger(question, syllabe.texte).juste).toBe(true);
      expect(LIRE_SYLLABES.corriger(question, syllabe.voyelle).juste).toBe(false);
    }
  });

  it("ne dit pas la syllabe quand l'enfant doit la lire seul", () => {
    for (const { question } of questions(IMAGE)) {
      const { parlee } = LIRE_SYLLABES.consigne(question);
      expect(parlee.map((p) => p.cle)).toEqual(['lis-la-syllabe']);
    }
  });

  it('associe à chaque syllabe des mots qui commencent par les mêmes lettres', () => {
    expect(MOTS_DEBUT).toHaveLength(31);
    for (const { mot, debut } of MOTS_DEBUT) {
      expect(slug(mot.mot).startsWith(slug(debut))).toBe(true);
    }
  });
});
