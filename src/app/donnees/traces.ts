/** Un point dans un carré de 100 sur 100, l'origine en haut à gauche. */
export interface Point {
  x: number;
  y: number;
}

/** Un trait tracé sans lever le crayon : des points à égale distance, dans le sens du geste. */
export type Trait = Point[];

const PAS = 4;

const point = (x: number, y: number): Point => ({ x, y });

/** Un morceau d'ellipse. 0° est à droite, 90° en bas, -90° en haut. */
const arc = (cx: number, cy: number, rx: number, ry: number, de: number, a: number): Point[] =>
  Array.from({ length: 41 }, (_, i) => {
    const angle = ((de + ((a - de) * i) / 40) * Math.PI) / 180;
    return point(cx + rx * Math.cos(angle), cy + ry * Math.sin(angle));
  });

/** Relie les points donnés par des segments, puis place un point à intervalle régulier. */
const trait = (...sommets: (Point | Point[])[]): Trait => {
  const ligne = sommets.flat();
  const resultat = [ligne[0]];
  let reste = PAS;
  for (let i = 1; i < ligne.length; i++) {
    let depart = ligne[i - 1];
    let longueur = Math.hypot(ligne[i].x - depart.x, ligne[i].y - depart.y);
    while (longueur >= reste) {
      const part = reste / longueur;
      depart = point(
        depart.x + (ligne[i].x - depart.x) * part,
        depart.y + (ligne[i].y - depart.y) * part,
      );
      resultat.push(depart);
      longueur -= reste;
      reste = PAS;
    }
    reste -= longueur;
  }
  return [...resultat, ligne[ligne.length - 1]];
};

const p = point;

/**
 * Les majuscules d'imprimerie, trait par trait. L'ordre et le sens suivent l'usage courant :
 * de haut en bas et de gauche à droite. L'école peut en enseigner un autre : il se change ici.
 */
export const TRACES: Record<string, Trait[]> = {
  A: [trait(p(50, 10), p(18, 90)), trait(p(50, 10), p(82, 90)), trait(p(30, 62), p(70, 62))],
  B: [
    trait(p(25, 10), p(25, 90)),
    trait(
      p(25, 10),
      arc(50, 29, 22, 19, -90, 90),
      p(25, 48),
      arc(52, 69, 25, 21, -90, 90),
      p(25, 90),
    ),
  ],
  C: [trait(arc(52, 50, 36, 40, -45, -315))],
  D: [trait(p(25, 10), p(25, 90)), trait(p(25, 10), arc(40, 50, 40, 40, -90, 90), p(25, 90))],
  E: [
    trait(p(25, 10), p(25, 90)),
    trait(p(25, 10), p(76, 10)),
    trait(p(25, 50), p(68, 50)),
    trait(p(25, 90), p(76, 90)),
  ],
  F: [trait(p(25, 10), p(25, 90)), trait(p(25, 10), p(76, 10)), trait(p(25, 50), p(68, 50))],
  G: [trait(arc(52, 50, 36, 40, -45, -325), p(82, 54), p(56, 54))],
  H: [trait(p(22, 10), p(22, 90)), trait(p(78, 10), p(78, 90)), trait(p(22, 50), p(78, 50))],
  I: [trait(p(50, 10), p(50, 90))],
  J: [trait(p(64, 10), p(64, 66), arc(43, 66, 21, 24, 0, 160))],
  K: [trait(p(25, 10), p(25, 90)), trait(p(76, 10), p(25, 54)), trait(p(42, 40), p(78, 90))],
  L: [trait(p(28, 10), p(28, 90), p(76, 90))],
  M: [
    trait(p(16, 10), p(16, 90)),
    trait(p(16, 10), p(50, 62), p(84, 10)),
    trait(p(84, 10), p(84, 90)),
  ],
  N: [trait(p(22, 10), p(22, 90)), trait(p(22, 10), p(78, 90)), trait(p(78, 10), p(78, 90))],
  O: [trait(arc(50, 50, 36, 40, -90, -450))],
  P: [trait(p(25, 10), p(25, 90)), trait(p(25, 10), arc(50, 31, 26, 21, -90, 90), p(25, 52))],
  Q: [trait(arc(50, 50, 36, 40, -90, -450)), trait(p(58, 66), p(86, 94))],
  R: [
    trait(p(25, 10), p(25, 90)),
    trait(p(25, 10), arc(50, 31, 26, 21, -90, 90), p(25, 52)),
    trait(p(46, 52), p(80, 90)),
  ],
  S: [trait(arc(50, 30, 27, 20, -30, -270), arc(50, 70, 29, 20, -90, 150))],
  T: [trait(p(50, 10), p(50, 90)), trait(p(16, 10), p(84, 10))],
  U: [trait(p(22, 10), arc(50, 60, 28, 30, 180, 0), p(78, 10))],
  V: [trait(p(18, 10), p(50, 90), p(82, 10))],
  W: [trait(p(8, 10), p(29, 90), p(50, 30), p(71, 90), p(92, 10))],
  X: [trait(p(20, 10), p(80, 90)), trait(p(80, 10), p(20, 90))],
  Y: [trait(p(20, 10), p(50, 50)), trait(p(80, 10), p(50, 50), p(50, 90))],
  Z: [trait(p(20, 10), p(80, 10), p(20, 90), p(80, 90))],
};
