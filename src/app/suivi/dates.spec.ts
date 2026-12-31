import { ecrireDuree, positionDansSemaine, semainesDuMois } from './dates';
import { basculer, jeuxFinisLe, PLANNING_VIDE } from './planning';

describe('dates', () => {
  it('commence la semaine le lundi', () => {
    expect(positionDansSemaine(new Date(2026, 11, 21))).toBe(0);
    expect(positionDansSemaine(new Date(2026, 11, 27))).toBe(6);
  });

  it.each([
    [2026, 1, 5], // février 2026 commence un dimanche
    [2027, 1, 4], // février 2027 tient en quatre semaines
    [2026, 11, 5],
    [2026, 7, 6],
  ])('découpe le mois %i-%i en %i semaines entières', (annee, mois, nombre) => {
    const semaines = semainesDuMois(new Date(annee, mois, 15));
    expect(semaines).toHaveLength(nombre);
    expect(semaines.every((s) => s.length === 7 && s[0].getDay() === 1)).toBe(true);
    const jours = semaines.flat().filter((d) => d.getMonth() === mois);
    expect(jours).toHaveLength(new Date(annee, mois + 1, 0).getDate());
  });

  it.each([
    [20_000, "moins d'1 min"],
    [12 * 60_000, '12 min'],
    [65 * 60_000, '1 h 05'],
  ])('écrit la durée %i', (ms, texte) => {
    expect(ecrireDuree(ms)).toBe(texte);
  });
});

describe('planning', () => {
  it('ajoute puis retire un jeu, sans modifier le planning reçu', () => {
    const avec = basculer(PLANNING_VIDE, 2, 'lettres');
    expect(avec[2]).toEqual(['lettres']);
    expect(PLANNING_VIDE[2]).toEqual([]);
    expect(basculer(avec, 2, 'lettres')).toEqual(PLANNING_VIDE);
  });

  it('ne coche un jeu que si une partie a été finie ce jour-là', () => {
    const resultat = { notion: 'x', erreurs: 0, duree: 0 };
    const partie = (exercice: string, jour: number, trouvees: number) => ({
      debut: new Date(2026, 11, jour, 17).getTime(),
      exercice,
      mode: null,
      niveau: '',
      nbQuestions: 2,
      resultats: Array(trouvees).fill(resultat),
    });
    const seances = [partie('fini', 23, 2), partie('arrete', 23, 1), partie('hier', 22, 2)];
    expect([...jeuxFinisLe(seances, new Date(2026, 11, 23))]).toEqual(['fini']);
  });
});
