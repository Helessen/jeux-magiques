import { dessinerPrincesse, enToile, Figurine } from './compagnons';
import { HAUTEUR_SCENE, LARGEUR_SCENE, rect } from './decor';
import { peindreBanniere, peindreConfettis, peindreSalle, peindreTorche } from './interieur';
import { Personnage } from './personnage';
import { CONTOUR, preparer } from './pixels';

type Ctx = CanvasRenderingContext2D;
const CAGE = { x: 150, y: 58, largeur: 62, hauteur: 98 };
export const CADENAS = 3;

/** En haut de la tour : la cage de la princesse et ses trois cadenas. */
export class ScenePrincesse {
  private readonly fond = preparer(LARGEUR_SCENE, HAUTEUR_SCENE, (ctx) => {
    peindreSalle(ctx, 142, 91);
    rect(ctx, CONTOUR, 88, 26, 34, 52);
    rect(ctx, '#2c3e78', 90, 28, 30, 48);
    rect(ctx, '#fff3b8', 104, 36, 9, 9);
    rect(ctx, '#2c3e78', 102, 34, 7, 8);
    for (const [x, y] of [
      [94, 50],
      [112, 58],
      [98, 66],
    ])
      rect(ctx, '#ffffff', x, y, 1, 1);
    rect(ctx, CONTOUR, 104, 28, 2, 48);
  });
  private readonly princesse = enToile(dessinerPrincesse());
  private readonly heros: Figurine;
  private libre: number | null = null;

  constructor(
    personnage: Personnage,
    private readonly calme: boolean,
  ) {
    this.heros = new Figurine(personnage);
  }

  liberer(maintenant: number): void {
    this.libre = maintenant;
  }

  peindre(ctx: Ctx, ouverts: number, maintenant: number): void {
    const temps = this.calme ? 0 : maintenant;
    const age = this.libre === null ? 0 : maintenant - this.libre;
    ctx.drawImage(this.fond, 0, 0);
    peindreTorche(ctx, 72, 58, temps);
    peindreTorche(ctx, 136, 58, temps);
    peindreBanniere(ctx, 26, 40, this.heros.couleur, this.heros.embleme);
    const joie = this.libre === null || this.calme ? 0 : Math.abs(Math.sin(age / 180)) * 5;
    const { x, y, largeur, hauteur } = CAGE;
    ctx.drawImage(this.princesse, x + 17, Math.round(y + hauteur - 42 - joie));
    // La cage remonte en trois images
    const leve = this.libre === null ? 0 : Math.min(2, Math.floor(age / 260) + 1) * 46;
    rect(ctx, '#8a93a8', x + 30, 0, 2, Math.max(0, y - leve - 6));
    ctx.save();
    ctx.translate(0, -leve);
    for (let i = 0; i < 7; i++) {
      rect(ctx, CONTOUR, x + i * 10, y, 3, hauteur);
      rect(ctx, '#e0a53c', x + i * 10 + 1, y, 1, hauteur);
    }
    rect(ctx, CONTOUR, x - 2, y - 6, largeur + 5, 8);
    rect(ctx, '#e0a53c', x - 1, y - 5, largeur + 3, 6);
    rect(ctx, CONTOUR, x - 2, y + hauteur - 4, largeur + 5, 7);
    rect(ctx, '#ad7420', x - 1, y + hauteur - 3, largeur + 3, 5);
    for (let i = ouverts; i < CADENAS; i++) this.peindreCadenas(ctx, x + 4 + i * 21, y + 14);
    ctx.restore();
    this.heros.peindre(ctx, 100, 166 - joie, this.libre === null ? 0 : 2);
    if (this.libre !== null) peindreConfettis(ctx, age);
  }

  private peindreCadenas(ctx: Ctx, x: number, y: number): void {
    rect(ctx, CONTOUR, x + 1, y - 5, 10, 7);
    rect(ctx, '#dde3ee', x + 2, y - 4, 8, 6);
    rect(ctx, CONTOUR, x + 4, y - 2, 4, 4);
    rect(ctx, CONTOUR, x - 1, y, 14, 12);
    rect(ctx, '#ffd43b', x, y + 1, 12, 10);
    rect(ctx, CONTOUR, x + 5, y + 4, 2, 4);
  }
}
