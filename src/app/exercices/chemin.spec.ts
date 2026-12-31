import { CHEMIN } from './chemin';

describe('Le chemin des nombres', () => {
  const [mode] = CHEMIN.modes;

  it('parle de chiffre quand tout s’écrit avec un seul signe, et de nombre sinon', () => {
    for (const niveau of CHEMIN.niveaux) {
      const suivante = CHEMIN.creerGenerateur({ niveau, mode }, Math.random);
      for (let i = 0; i < 200; i++) {
        const question = suivante();
        const unSeulSigne = Math.max(...question.suite, ...question.choix) < 10;
        const { ecrite, parlee } = CHEMIN.consigne(question);
        const mot = unSeulSigne ? 'Quel chiffre manque' : 'Quel nombre manque';
        expect(ecrite).toContain(mot);
        expect(parlee[0].texte).toContain(mot);
      }
    }
  });
});
