import { convient, estVoisin, niveauDeDepart, niveauxPour, parClasse } from './classe';

const niveaux = [{ nom: 'Facile' }, { nom: 'Moyen' }];

describe('Classe', () => {
  it("garde tous les jeux tant que la classe de l'enfant n'est pas précisée", () => {
    expect(convient({ classes: ['CP'] }, undefined)).toBe(true);
    expect(convient({}, 'GS')).toBe(true);
    expect(convient({ classes: ['CP'] }, 'GS')).toBe(false);
    expect(convient({ classes: ['GS', 'CP'] }, 'CP')).toBe(true);
  });

  it('réserve certains niveaux à une classe', () => {
    const [facile, reserve] = [{ nom: 'Facile' }, { nom: 'Difficile', classes: ['CP'] as const }];
    expect(niveauxPour([facile, reserve], 'GS')).toEqual([facile]);
    expect(niveauxPour([facile, reserve], 'CP')).toEqual([facile, reserve]);
    expect(niveauxPour([facile, reserve], undefined)).toEqual([facile, reserve]);
  });

  it("propose à côté les jeux d'une classe voisine seulement", () => {
    expect(estVoisin({ classes: ['CP'] }, 'GS')).toBe(true);
    expect(estVoisin({ classes: ['PS', 'MS'] }, 'GS')).toBe(true);
    expect(estVoisin({ classes: ['PS'] }, 'GS')).toBe(true);
    expect(estVoisin({ classes: ['PS'] }, 'CP')).toBe(false);
    expect(estVoisin({ classes: ['PS', 'MS'] }, 'CP')).toBe(false);
    expect(estVoisin({ classes: ['CP'] }, 'PS')).toBe(false);
  });

  it('range chaque jeu une seule fois, dans la plus petite de ses classes', () => {
    const jeu = (...classes: ('PS' | 'MS' | 'GS' | 'CP')[]) => ({ exercice: { classes } });
    const [cp, gsCp, ps, psGs] = [jeu('CP'), jeu('GS', 'CP'), jeu('PS'), jeu('GS', 'PS')];
    const groupes = parClasse([cp, gsCp, ps, psGs]);
    expect(groupes.map((g) => [g.id, g.jeux])).toEqual([
      ['PS', [ps, psGs]],
      ['GS', [gsCp]],
      ['CP', [cp]],
    ]);
  });

  it('commence plus haut en CP un jeu connu depuis la grande section', () => {
    expect(niveauDeDepart({ classes: ['GS', 'CP'], niveaux }, 'CP').nom).toBe('Moyen');
    expect(niveauDeDepart({ classes: ['GS', 'CP'], niveaux }, 'GS').nom).toBe('Facile');
    expect(niveauDeDepart({ classes: ['CP'], niveaux }, 'CP').nom).toBe('Facile');
    expect(niveauDeDepart({ classes: ['GS', 'CP'], niveaux }, undefined).nom).toBe('Facile');
  });
});
