import { completer, PRENOM_EN_MORCEAUX } from './prenom';

describe('Mon prénom en morceaux', () => {
  it('donne exactement les lettres du mot', () => {
    for (const mode of PRENOM_EN_MORCEAUX.modes) {
      const niveau = PRENOM_EN_MORCEAUX.niveaux[0];
      const { mot, lettres } = PRENOM_EN_MORCEAUX.creerGenerateur({ niveau, mode }, Math.random)();
      expect([...lettres].sort()).toEqual([...mot.texte].sort());
    }
  });

  it("fait écrire le prénom de l'enfant qui joue", () => {
    const [mode] = PRENOM_EN_MORCEAUX.modes;
    const niveau = PRENOM_EN_MORCEAUX.niveaux[0];
    const reglages = { niveau, mode, prenom: 'Zoé' };
    expect(PRENOM_EN_MORCEAUX.creerGenerateur(reglages, Math.random)().mot.texte).toBe('ZOÉ');
    expect(PRENOM_EN_MORCEAUX.parolesPour!('Zoé').map((p) => [p.cle, p.texte])).toEqual([
      ['ecrit-zoe', 'Zoé'],
      ['lettre-z', 'zède'],
      ['lettre-o', 'o'],
      ['lettre-e-aigu', 'é'],
    ]);
  });

  it('remplit seul les tirets et les espaces', () => {
    expect(completer('JEAN-LUC', 'JEAN')).toBe('JEAN-');
    expect(completer('JEAN-LUC', 'JEA')).toBe('JEA');
    expect(completer('JEAN-LUC', 'JEAN-LUC')).toBe('JEAN-LUC');
  });

  it('nomme la mauvaise lettre', () => {
    const question = {
      mot: { texte: 'PAPA', emoji: '', parole: { cle: 'ecrit-papa', texte: 'Papa' } },
      modele: { texte: 'PAPA', image: false },
      lettres: [...'PAPA'],
    };
    const { juste, paroles } = PRENOM_EN_MORCEAUX.corriger(question, 'PP');
    expect(juste).toBe(false);
    expect(paroles[1].texte).toBe('pé');
    expect(PRENOM_EN_MORCEAUX.corriger(question, 'PAPA').juste).toBe(true);
  });
});
