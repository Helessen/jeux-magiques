import { creerDeclaration, Declaration, estFinie, poser } from './declaration';

const toucher = (d: Declaration, lettre: string) =>
  poser(
    d,
    d.lettres.findIndex((l) => l.lettre === lettre && !l.prise),
  );

describe("Déclarer l'attaque", () => {
  it('accepte deux fois la même lettre, et passe les tirets tout seul', () => {
    let d = creerDeclaration('Anne-Zoé', 1);
    expect(d.modele).toBe(false);
    for (const lettre of 'ANNEZOÉ') d = toucher(d, lettre);
    expect(d.ecrit).toBe('ANNE-ZOÉ');
    expect(estFinie(d)).toBe(true);
    expect(d.erreurs).toBe(0);
  });

  it('montre le modèle au niveau facile, et après deux erreurs aux autres niveaux', () => {
    expect(creerDeclaration('Léo', 0).modele).toBe(true);
    let d = toucher(creerDeclaration('Léo', 1), 'O');
    expect(d.modele).toBe(false);
    d = toucher(d, 'O');
    expect(d).toMatchObject({ modele: true, aide: true, erreurs: 2, ecrit: '' });
  });

  it('ajoute trois lettres étrangères au prénom au niveau difficile', () => {
    const { lettres } = creerDeclaration('Léo', 2);
    expect(lettres.length).toBe(6);
    // Un E sans accent serait un piège injuste à côté du É
    expect(lettres.filter((l) => l.lettre === 'E').length).toBe(0);
  });
});
