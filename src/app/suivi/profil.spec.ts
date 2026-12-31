import {
  avatarLibre,
  AVATARS,
  lireNom,
  lirePrenom,
  nomAffiche,
  Profil,
  trierProfils,
} from './profil';

const profil = (prenom: string, emoji = ''): Profil => ({ id: prenom, prenom, emoji });

describe('Profil', () => {
  it('nettoie le prénom', () => {
    expect(lirePrenom('  Zoé ')).toBe('Zoé');
    expect(lirePrenom('Jean-Luc')).toBe('Jean-Luc');
    expect(lirePrenom('N’Golo')).toBe("N'Golo");
    expect(lirePrenom('Lou   Ann')).toBe('Lou Ann');
    // Un accent tapé séparément de sa lettre redevient une seule lettre
    expect(lirePrenom('Zoe\u0301')).toHaveLength(3);
  });

  it.each(['', '   ', 'Léo2', '-', 'Léo 😀', 'Abcdefghijklmnopq'])('refuse « %s »', (saisie) => {
    expect(lirePrenom(saisie)).toBeNull();
  });

  it('accepte un nom vide, mais pas un nom avec des chiffres', () => {
    expect(lireNom('  ')).toBeUndefined();
    expect(lireNom(' Le  Goff ')).toBe('Le Goff');
    expect(lireNom('Martin 2')).toBeNull();
  });

  it("n'ajoute le nom que si deux joueurs ont le même prénom", () => {
    const enfant = (id: string, prenom: string, nom?: string): Profil => ({
      ...profil(prenom),
      id,
      nom,
    });
    const afficher = (...joueurs: Profil[]) => joueurs.map((p) => nomAffiche(p, joueurs));
    const tom = enfant('1', 'Tom', 'Martin');
    expect(afficher(tom, enfant('2', 'Léa', 'Petit'))).toEqual(['Tom', 'Léa']);
    expect(afficher(tom, enfant('2', 'tom', 'Durand'))).toEqual(['Tom M.', 'tom D.']);
    expect(afficher(tom, enfant('2', 'Tom', 'Morel'))).toEqual(['Tom Martin', 'Tom Morel']);
    expect(afficher(tom, enfant('2', 'Tom'))).toEqual(['Tom M.', 'Tom']);
  });

  it("donne une émoticône différente à chacun, tant qu'il en reste", () => {
    const profils: Profil[] = [];
    for (let i = 0; i < AVATARS.length; i++) profils.push(profil(`${i}`, avatarLibre(profils)));
    expect(new Set(profils.map((p) => p.emoji)).size).toBe(AVATARS.length);
    expect(AVATARS).toContain(avatarLibre(profils));
  });

  it("range les prénoms dans l'ordre alphabétique, accents compris", () => {
    const tries = trierProfils(['Zoé', 'Émile', 'Adam', 'Fanny'].map((p) => profil(p)));
    expect(tries.map((p) => p.prenom)).toEqual(['Adam', 'Émile', 'Fanny', 'Zoé']);
    const [b, a] = ['Martin', 'Durand'].map((nom) => ({ ...profil('Tom'), nom }));
    expect(trierProfils([b, a])).toEqual([a, b]);
  });
});
