import {
  CONFUSIONS,
  creerManche,
  estGagnee,
  estJuste,
  FLECHES_DE_SECOURS,
  Manche,
  prochaineCible,
  resultats,
  secourir,
  tirer,
} from './archers';

const suite = (graine: number) => () => (graine = (graine * 16807) % 2147483647) / 2147483647;
const bonne = (m: Manche, i: number) => m.archers[i].lettre.toLowerCase();
const fausse = (m: Manche, i: number) => m.choix.find((c) => !estJuste(m, i, c))!;

describe('Épreuve des archers', () => {
  it('propose trois archers, cinq flèches et six minuscules différentes', () => {
    for (let graine = 1; graine < 300; graine++) {
      const m = creerManche(1, suite(graine));
      expect(m.fleches).toBe(5);
      expect(new Set(m.archers.map((a) => a.lettre)).size).toBe(3);
      expect(m.choix.length).toBe(6);
      expect(new Set(m.choix).size).toBe(6);
      m.archers.forEach((_, i) => expect(m.choix).toContain(bonne(m, i)));
    }
  });

  it('ne propose jamais la bonne lettre comme piège', () => {
    for (const [lettre, pieges] of Object.entries(CONFUSIONS)) {
      expect(pieges).not.toContain(lettre.toLowerCase());
      expect(new Set(pieges).size).toBe(3);
    }
  });

  it('fait tomber le bon archer, puis vise le suivant', () => {
    let m = creerManche(1, suite(3));
    m = tirer(m, 0, bonne(m, 0));
    expect(m.fleches).toBe(4);
    expect(m.archers.map((a) => a.touche)).toEqual([true, false, false]);
    expect(prochaineCible(m)).toBe(1);
    m = tirer(tirer(m, 1, bonne(m, 1)), 2, bonne(m, 2));
    expect(estGagnee(m)).toBe(true);
    expect(resultats(m).every((r) => r.erreurs === 0 && !r.aide)).toBe(true);
  });

  it("donne des flèches et note l'aide quand il n'y en a plus", () => {
    let m = creerManche(1, suite(5));
    m = tirer(m, 0, bonne(m, 0));
    for (let i = 0; i < 4; i++) m = tirer(m, 1, fausse(m, 1));
    expect(m.fleches).toBe(0);
    m = secourir(m);
    expect(m.fleches).toBe(FLECHES_DE_SECOURS);
    expect(resultats(m).map((r) => r.aide)).toEqual([false, true, true]);
    expect(resultats(m)[1].erreurs).toBe(4);
  });

  it('propose plus de lettres quand la difficulté monte, sans piège proche au plus facile', () => {
    for (let graine = 1; graine < 200; graine++) {
      expect(creerManche(2, suite(graine)).choix.length).toBe(8);
      const m = creerManche(0, suite(graine));
      expect(m.choix.length).toBe(4);
      const bonnes = m.archers.map((_, i) => bonne(m, i));
      const piege = m.choix.find((c) => !bonnes.includes(c))!;
      for (const { lettre } of m.archers) expect(CONFUSIONS[lettre]).not.toContain(piege);
    }
  });
});
