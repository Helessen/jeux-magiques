import { autocollantDe, autocollantsDuJour, niemeAutocollant, composerAlbum, PAGES } from './album';
import { Seance } from './seance';

const TOTAL = PAGES.flatMap((p) => p.autocollants).length;

const partie = (debut: number, trouvees = 1, exercice = 'plus'): Seance => ({
  debut,
  exercice,
  mode: null,
  niveau: '',
  nbQuestions: 1,
  resultats: Array.from({ length: trouvees }, () => ({ notion: 'x', erreurs: 0, duree: 0 })),
});
const parties = (nombre: number) => Array.from({ length: nombre }, (_, i) => partie(i + 1));

describe('Album', () => {
  it('a des pages égales, sans autocollant en double', () => {
    expect(new Set(PAGES.map((p) => p.autocollants.length)).size).toBe(1);
    expect(new Set(PAGES.flatMap((p) => p.autocollants)).size).toBe(TOTAL);
  });

  it('donne un autocollant par partie finie, dans l’ordre où elles ont été jouées', () => {
    const { nbGagnes, pages } = composerAlbum([partie(3), partie(2, 0), partie(1)]);
    expect(nbGagnes).toBe(2);
    expect(pages[0].slice(0, 3).map((c) => c.emoji)).toEqual([
      niemeAutocollant(1),
      niemeAutocollant(2),
      null,
    ]);
    expect(pages[0][1].parties[0].debut).toBe(3);
  });

  it("s'ouvre à la page du dernier autocollant", () => {
    expect(composerAlbum([]).pageCourante).toBe(0);
    expect(composerAlbum(parties(15)).pageCourante).toBe(0);
    expect(composerAlbum(parties(16)).pageCourante).toBe(1);
  });

  it('recommence au début quand il est plein', () => {
    const { pages, pageCourante } = composerAlbum(parties(TOTAL + 1));
    expect(pageCourante).toBe(0);
    expect(pages[0][0].parties).toHaveLength(2);
    expect(niemeAutocollant(TOTAL + 1)).toBe(niemeAutocollant(1));
  });

  it('donne un seul autocollant par jeu et par jour, sans retirer ceux d’avant la règle', () => {
    const le = (jour: number, heure: number) => new Date(2027, 0, jour, heure).getTime();
    const seances = [
      ...parties(5), // le même jour, mais avant la règle : toutes comptent
      partie(le(4, 9)),
      partie(le(4, 10)),
      partie(le(4, 11), 1, 'lettres'),
      partie(le(5, 9), 0),
      partie(le(5, 10)),
    ];
    expect(composerAlbum(seances).nbGagnes).toBe(8);
    expect(autocollantDe(le(4, 9), seances)).toBe(niemeAutocollant(6));
    expect(autocollantDe(le(4, 10), seances)).toBeNull();
    expect([...autocollantsDuJour(seances, new Date(2027, 0, 4, 20))]).toEqual([
      ['plus', niemeAutocollant(6)],
      ['lettres', niemeAutocollant(7)],
    ]);
    // Une partie abandonnée ne prive pas de l'autocollant du jour
    expect(autocollantDe(le(5, 10), seances)).toBe(niemeAutocollant(8));
  });
});
