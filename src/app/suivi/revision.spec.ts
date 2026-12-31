import { notionsARevoir } from './revision';

/** Une question sur « B », jouée tel jour de janvier : « x » pour ratée, « o » pour réussie. */
const historique = (...parties: [jour: number, resultat: 'o' | 'x'][]) =>
  parties.map(([jour, resultat]) => ({
    debut: new Date(2027, 0, jour, 17).getTime(),
    exercice: 'lettres',
    mode: null,
    niveau: '',
    nbQuestions: 10,
    resultats: [{ notion: 'B', erreurs: resultat === 'x' ? 1 : 0, duree: 0 }],
  }));

const aRevoir = (jour: number, seances: ReturnType<typeof historique>) =>
  notionsARevoir(seances, 'lettres', null, new Date(2027, 0, jour, 9)).length > 0;

describe('notionsARevoir', () => {
  it('fait revenir une question ratée le lendemain, pas le jour même', () => {
    const seances = historique([4, 'x']);
    expect(aRevoir(4, seances)).toBe(false);
    expect(aRevoir(5, seances)).toBe(true);
    expect(aRevoir(20, seances)).toBe(true);
  });

  it('espace les révisions réussies : 1, 3 puis 7 jours', () => {
    const uneReussite = historique([4, 'x'], [5, 'o']);
    expect(aRevoir(7, uneReussite)).toBe(false);
    expect(aRevoir(8, uneReussite)).toBe(true);
    const deuxReussites = historique([4, 'x'], [5, 'o'], [8, 'o']);
    expect(aRevoir(14, deuxReussites)).toBe(false);
    expect(aRevoir(15, deuxReussites)).toBe(true);
    expect(aRevoir(30, historique([4, 'x'], [5, 'o'], [8, 'o'], [15, 'o']))).toBe(false);
  });

  it('ne compte pas une réussite trop précoce, et repart du début après une erreur', () => {
    expect(aRevoir(5, historique([4, 'x'], [4, 'o']))).toBe(true);
    expect(aRevoir(10, historique([4, 'x'], [5, 'o'], [9, 'x']))).toBe(true);
  });

  it('ignore les questions jamais ratées et les autres jeux', () => {
    expect(aRevoir(20, historique([4, 'o']))).toBe(false);
    expect(notionsARevoir(historique([4, 'x']), 'plus', null, new Date(2027, 0, 9))).toEqual([]);
  });
});
