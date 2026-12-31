import { lireJour } from './dates';
import {
  estPassee,
  Groupe,
  joursRestants,
  lireNomGroupe,
  premiereExpiration,
  proposerNom,
  trierGroupes,
} from './groupe';

const groupe = (nom: string): Groupe => ({ id: nom, nom });

describe('Groupe', () => {
  it("propose l'année scolaire en cours, puis la suivante", () => {
    expect(proposerNom([], new Date(2026, 11, 24))).toBe('2026-2027');
    expect(proposerNom([], new Date(2027, 5, 1))).toBe('2026-2027');
    expect(proposerNom([], new Date(2027, 7, 25))).toBe('2027-2028');
    expect(proposerNom([groupe('2026-2027')], new Date(2026, 11, 24))).toBe('2027-2028');
  });

  it('refuse un nom vide, trop long ou déjà pris', () => {
    expect(lireNomGroupe('  Petite   section ', [])).toBe('Petite section');
    expect(lireNomGroupe('  ', [])).toBeNull();
    expect(lireNomGroupe('x'.repeat(25), [])).toBeNull();
    expect(lireNomGroupe('ce1', [groupe('CE1')])).toBeNull();
  });

  it('range les années dans le bon ordre', () => {
    const tries = trierGroupes(['2027-2028', 'CP', '2026-2027'].map(groupe));
    expect(tries.map((g) => g.nom)).toEqual(['2026-2027', '2027-2028', 'CP']);
  });
});

describe("La date d'effacement", () => {
  it('refuse une date vide ou qui n’existe pas', () => {
    expect(lireJour('2027-08-31')).toBe('2027-08-31');
    expect(['', '2027-02-31', '31/08/2027', '2027-8-31'].map(lireJour)).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });

  it('compte les jours entiers, même au changement d’heure', () => {
    expect(joursRestants('2027-03-29', new Date(2027, 2, 27, 23, 59))).toBe(2);
    expect(estPassee('2027-08-31', new Date(2027, 7, 30, 23, 59))).toBe(false);
    expect(estPassee('2027-08-31', new Date(2027, 7, 31))).toBe(true);
    expect(premiereExpiration(new Date(2026, 11, 31, 12))).toBe('2027-01-01');
  });
});
