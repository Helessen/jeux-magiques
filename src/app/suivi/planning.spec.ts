import { jeuxOuverts } from './planning';

describe('jeuxOuverts', () => {
  it("n'ouvre que les jeux prévus tant qu'il en reste un à terminer", () => {
    expect(jeuxOuverts(['lettres', 'syllabes'], new Set(['lettres', 'plus']))).toEqual(
      new Set(['lettres', 'syllabes']),
    );
  });

  it('ouvre tous les jeux quand ceux du jour sont terminés', () => {
    expect(jeuxOuverts(['lettres', 'syllabes'], new Set(['syllabes', 'lettres']))).toBeNull();
  });

  it("ouvre tous les jeux un jour où rien n'est prévu", () => {
    expect(jeuxOuverts([], new Set())).toBeNull();
  });
});
