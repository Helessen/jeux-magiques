import { Figurine } from './compagnons';
import { HAUTEUR_SCENE, LARGEUR_SCENE, rect } from './decor';
import { peindreSalle, peindreTorche } from './interieur';
import { Personnage } from './personnage';
import { CONTOUR, preparer } from './pixels';

type Ctx = CanvasRenderingContext2D;
export const DUREE_SORTIE = 1500;

/** La place des points sur un dé, dans une grille de 3 sur 3. */
const POINTS: Readonly<Record<number, readonly number[]>> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

/** Un cachot pour rire : de la paille, une souris, et une plaque qui dit quelle clé prendre. */
export class SceneCachot {
  private readonly fond = preparer(LARGEUR_SCENE, HAUTEUR_SCENE, (ctx) => {
    peindreSalle(ctx, 142, 13);
    for (let i = 0; i < 70; i++) {
      rect(ctx, i % 3 ? '#e0b64c' : '#f3d27a', 12 + ((i * 37) % 84), 152 + ((i * 7) % 16), 7, 1);
    }
    rect(ctx, CONTOUR, 24, 30, 34, 26);
    rect(ctx, '#83c8f5', 26, 32, 30, 22);
    for (const x of [33, 41, 49]) rect(ctx, CONTOUR, x, 30, 3, 26);
    // La souris
    rect(ctx, CONTOUR, 96, 164, 12, 7);
    rect(ctx, '#b8b2c6', 97, 165, 10, 5);
    rect(ctx, '#f4a6bd', 105, 162, 3, 3);
    rect(ctx, CONTOUR, 108, 167, 1, 1);
    rect(ctx, '#f4a6bd', 90, 169, 7, 1);
    // La plaque du dé
    rect(ctx, CONTOUR, 99, 33, 58, 58);
    rect(ctx, '#fff8e6', 101, 35, 54, 54);
  });
  private readonly heros: Figurine;
  private sortie: number | null = null;

  constructor(
    personnage: Personnage,
    private readonly calme: boolean,
  ) {
    this.heros = new Figurine(personnage);
  }

  ouvrir(maintenant: number): void {
    this.sortie = maintenant;
  }

  /** Quand l'aide compte, les points déjà comptés changent de couleur. */
  peindre(ctx: Ctx, points: number, comptes: number, maintenant: number): void {
    const age = this.sortie === null ? 0 : maintenant - this.sortie;
    ctx.drawImage(this.fond, 0, 0);
    peindreTorche(ctx, 82, 50, this.calme ? 0 : maintenant);
    (POINTS[points] ?? []).forEach((place, i) => {
      const [x, y] = [109 + (place % 3) * 15, 43 + Math.floor(place / 3) * 15];
      rect(ctx, CONTOUR, x, y + 1, 9, 7);
      rect(ctx, CONTOUR, x + 1, y, 7, 9);
      rect(ctx, i < comptes ? '#f08c00' : '#d43d3d', x + 1, y + 1, 7, 7);
    });
    const x = 54 + Math.max(0, age - 400) * 0.16;
    if (this.sortie === null || age < 700) {
      this.heros.peindreSansArmes(ctx, x, 166);
    } else {
      // L'enfant retrouve son épée et son bouclier en sortant
      this.heros.peindre(ctx, x, 166 - (this.calme ? 0 : Math.abs(Math.sin(age / 80)) * 3));
    }
    // La grille se lève en trois images
    const leve = this.sortie === null ? 0 : Math.min(3, Math.floor(age / 130) + 1) * 42;
    for (let i = 0; i < 6; i++) {
      rect(ctx, CONTOUR, 172 + i * 13, 10 - leve, 5, 142);
      rect(ctx, '#8a93a8', 173 + i * 13, 10 - leve, 3, 142);
      rect(ctx, '#c9d1e0', 173 + i * 13, 10 - leve, 1, 142);
    }
    for (const y of [24, 80, 136]) {
      rect(ctx, CONTOUR, 168, y - leve, 80, 6);
      rect(ctx, '#8a93a8', 168, y + 1 - leve, 80, 4);
    }
    rect(ctx, CONTOUR, 164, 0, 5, 152);
    rect(ctx, CONTOUR, 247, 0, 5, 152);
    rect(ctx, CONTOUR, 160, 0, 96, 12);
    rect(ctx, '#5d5776', 161, 0, 94, 10);
  }
}
