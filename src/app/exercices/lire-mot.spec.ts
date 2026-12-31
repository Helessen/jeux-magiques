import { LIRE_MOT } from './lire-mot';

describe('Lire un mot', () => {
  it.each(LIRE_MOT.modes)('$nom : une seule bonne carte, et aucune en double', (mode) => {
    for (const niveau of LIRE_MOT.niveaux) {
      const suivante = LIRE_MOT.creerGenerateur({ niveau, mode }, Math.random);
      for (let i = 0; i < 200; i++) {
        const question = suivante();
        const { cartes, bonne } = question;
        expect(new Set(cartes.map((c) => c.affichage)).size).toBe(niveau.nbCartes);
        expect(cartes.filter((c) => LIRE_MOT.corriger(question, c).juste)).toEqual([bonne]);
      }
    }
  });

  it("ne dit pas le mot quand l'enfant doit le lire", () => {
    const [niveau] = LIRE_MOT.niveaux;
    const [mode] = LIRE_MOT.modes;
    const question = LIRE_MOT.creerGenerateur({ niveau, mode }, Math.random)();
    expect(LIRE_MOT.consigne(question).parlee.map((p) => p.cle)).toEqual(['lis-le-mot']);
  });

  it('trouve chaque mot des listes dans la banque de mots', () => {
    expect(LIRE_MOT.niveaux.map((n) => n.mots.length)).toEqual([10, 17, 30]);
  });

  it('propose au niveau moyen des mots qui commencent par la même lettre', () => {
    const niveau = LIRE_MOT.niveaux[1];
    const suivante = LIRE_MOT.creerGenerateur({ niveau, mode: LIRE_MOT.modes[0] }, Math.random);
    const questions = niveau.mots.map(() => suivante());
    const { cartes } = questions.find((q) => q.mot.mot === 'panda')!;
    expect(cartes.every((c) => c.mot.mot.startsWith('p'))).toBe(true);
  });
});
