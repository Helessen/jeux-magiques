import { MOTS } from '../donnees/mots';
import { MODE_UNIQUE } from '../moteur/exercice';
import { SYLLABES } from './syllabes';

describe('Le tambour des syllabes', () => {
  it.each(SYLLABES.niveaux)('ne tire que des mots du niveau : $nom', (niveau) => {
    const suivante = SYLLABES.creerGenerateur({ niveau, mode: MODE_UNIQUE }, Math.random);
    for (let i = 0; i < MOTS.length; i++) {
      const { mot, syllabes } = suivante();
      expect(syllabes).toBe(mot.syllabes);
      expect(syllabes).toBeGreaterThanOrEqual(1);
      expect(syllabes).toBeLessThanOrEqual(niveau.max);
    }
  });

  it.each([
    ['chat', 1, 'Il y a une syllabe.'],
    ['lapin', 2, 'Il y a deux syllabes.'],
  ])('corrige « %s »', (nom, syllabes, phrase) => {
    const question = { mot: MOTS.find((m) => m.mot === nom)!, syllabes };
    expect(SYLLABES.corriger(question, syllabes + 1).juste).toBe(false);
    const bonne = SYLLABES.corriger(question, syllabes);
    expect(bonne.juste).toBe(true);
    expect(bonne.paroles.map((p) => p.texte).join(' ')).toBe(phrase);
  });
});
