/**
 * Le pixel art du château. Un dessin est écrit en texte : une ligne par rangée de pixels, une lettre
 * par couleur, un point pour un pixel vide. Tout reste du code : rien à télécharger, et une couleur
 * se change en remplaçant une seule valeur.
 */
export type Couleur = string | null;
export type Palette = Readonly<Record<string, string>>;

export interface Dessin {
  largeur: number;
  hauteur: number;
  /** Rangée par rangée. Null pour un pixel vide. */
  pixels: readonly Couleur[];
}

export const CONTOUR = '#2b1d2e';

export const lireDessin = (rangees: readonly string[], palette: Palette): Dessin => {
  const largeur = rangees[0].length;
  const pixels = rangees.flatMap((rangee) => {
    if (rangee.length !== largeur) throw new Error(`Rangée de ${rangee.length} pixels : ${rangee}`);
    return [...rangee].map((lettre) => {
      if (lettre === '.') return null;
      if (!palette[lettre]) throw new Error(`Couleur inconnue : ${lettre}`);
      return palette[lettre];
    });
  });
  return { largeur, hauteur: rangees.length, pixels };
};

/** Un calque et la place de son coin en haut à gauche. */
export interface Calque {
  dessin: Dessin;
  x?: number;
  y?: number;
}

/** Pose les calques l'un sur l'autre, le dernier devant. Ce qui dépasse est coupé. */
export const superposer = (
  largeur: number,
  hauteur: number,
  calques: readonly Calque[],
): Dessin => {
  const pixels = new Array<Couleur>(largeur * hauteur).fill(null);
  for (const { dessin, x = 0, y = 0 } of calques) {
    dessin.pixels.forEach((couleur, i) => {
      const [px, py] = [x + (i % dessin.largeur), y + Math.floor(i / dessin.largeur)];
      if (couleur && px >= 0 && px < largeur && py >= 0 && py < hauteur) {
        pixels[py * largeur + px] = couleur;
      }
    });
  }
  return { largeur, hauteur, pixels };
};

/** Entoure la silhouette d'un trait foncé : le personnage se détache de n'importe quel décor. */
export const entourer = (dessin: Dessin, couleur = CONTOUR): Dessin => {
  const { largeur, hauteur, pixels } = dessin;
  const plein = (x: number, y: number) =>
    x >= 0 && x < largeur && y >= 0 && y < hauteur && pixels[y * largeur + x] !== null;
  return {
    ...dessin,
    pixels: pixels.map((actuelle, i) => {
      const [x, y] = [i % largeur, Math.floor(i / largeur)];
      const bord = plein(x - 1, y) || plein(x + 1, y) || plein(x, y - 1) || plein(x, y + 1);
      return actuelle ?? (bord ? couleur : null);
    }),
  };
};

/** Éclaircit (part positive) ou assombrit (part négative) une couleur « #rrggbb ». */
export const nuancer = (couleur: string, part: number): string => {
  const cible = part > 0 ? 255 : 0;
  const composantes = [1, 3, 5].map((i) => {
    const valeur = parseInt(couleur.slice(i, i + 2), 16);
    return Math.round(valeur + (cible - valeur) * Math.abs(part));
  });
  return `#${composantes.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

export const peindre = (
  ctx: CanvasRenderingContext2D,
  { largeur, pixels }: Dessin,
  x = 0,
  y = 0,
): void => {
  pixels.forEach((couleur, i) => {
    if (!couleur) return;
    ctx.fillStyle = couleur;
    ctx.fillRect(Math.round(x) + (i % largeur), Math.round(y) + Math.floor(i / largeur), 1, 1);
  });
};

/** Prépare un dessin une seule fois : le recopier à chaque image de l'animation va plus vite. */
export const preparer = (
  largeur: number,
  hauteur: number,
  tracer: (ctx: CanvasRenderingContext2D) => void,
): HTMLCanvasElement => {
  const toile = document.createElement('canvas');
  toile.width = largeur;
  toile.height = hauteur;
  const ctx = toile.getContext('2d');
  if (ctx) tracer(ctx);
  return toile;
};
