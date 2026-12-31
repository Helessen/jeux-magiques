import { Seance } from './seance';
import { compterTemps, estEtiquetee, legendeMoyenne, resumerRegularite } from './temps';

const MINUTE = 60_000;
const AUJOURDHUI = new Date(2026, 11, 26, 18);
const SEMAINE = { nom: '7 derniers jours', jours: 7 };
const TOUT = { nom: 'Depuis le début', jours: null };

/** Une partie d'une seule question, jouée il y a quelques jours. */
const partie = (ilYA: number, minutes: number): Seance => ({
  debut: new Date(2026, 11, 26 - ilYA, 10).getTime(),
  exercice: 'plus',
  mode: null,
  niveau: 'Facile',
  nbQuestions: 1,
  resultats: [{ notion: 'x', erreurs: 0, duree: minutes * MINUTE }],
});

describe('Temps de jeu', () => {
  it('donne une colonne par jour, même sans activité', () => {
    const temps = compterTemps([partie(2, 4), partie(0, 5), partie(0, 7)], SEMAINE, AUJOURDHUI);
    expect(temps.pas).toBe('jour');
    expect(temps.colonnes.map((c) => c.duree / MINUTE)).toEqual([0, 0, 0, 0, 4, 0, 12]);
    expect(temps.colonnes.at(-1)?.parties).toBe(2);
    expect(resumerRegularite(temps)).toBe('A joué 2 jours sur 7.');
  });

  it('calcule la moyenne sur les seuls jours joués', () => {
    const temps = compterTemps([partie(2, 4), partie(0, 12)], SEMAINE, AUJOURDHUI);
    expect(temps.moyenne).toBe(8 * MINUTE);
    expect(legendeMoyenne(temps)).toBe('Moyenne des jours joués : 8 min');
  });

  it('gradue avec des nombres ronds, au-dessus de la plus grande colonne', () => {
    const temps = compterTemps([partie(0, 12)], SEMAINE, AUJOURDHUI);
    expect(temps.graduations.map((g) => g / MINUTE)).toEqual([0, 5, 10, 15]);
  });

  it("regroupe par semaine puis par mois quand l'historique est long", () => {
    expect(compterTemps([partie(20, 1)], TOUT, AUJOURDHUI).pas).toBe('jour');
    const semaines = compterTemps([partie(60, 1), partie(1, 2)], TOUT, AUJOURDHUI);
    expect(semaines.pas).toBe('semaine');
    expect(semaines.colonnes[0].debut.getDay()).toBe(1);
    const mois = compterTemps([partie(400, 1), partie(1, 2)], TOUT, AUJOURDHUI);
    expect(mois.pas).toBe('mois');
    for (const temps of [semaines, mois]) {
      const parties = temps.colonnes.reduce((total, c) => total + c.parties, 0);
      expect(parties).toBe(2);
    }
  });

  it('étiquette toujours la dernière colonne', () => {
    const temps = compterTemps([], { nom: '', jours: 30 }, AUJOURDHUI);
    const etiquettes = temps.colonnes.map((_, i) => estEtiquetee(temps, i));
    expect(etiquettes.at(-1)).toBe(true);
    expect(etiquettes.filter(Boolean)).toHaveLength(6);
    expect(temps.graduations).toEqual([0, MINUTE]);
  });
});
