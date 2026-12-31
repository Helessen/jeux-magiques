import { Figurine } from './compagnons';
import { couleurEnnemie } from './couleurs-chateau';
import { BOIS, HAUTEUR_SCENE, LARGEUR_SCENE, PIERRE, rect } from './decor';
import { peindreBanniere, peindreSalle, peindreTorche } from './interieur';
import { Personnage } from './personnage';
import { CONTOUR, preparer } from './pixels';

type Ctx = CanvasRenderingContext2D;
export const DUREE_OUVERTURE = 1100;
const PORTE = { x: 84, y: 26, largeur: 88, hauteur: 116 };
export const SERRURES = [100, 128, 156] as const;
export const HAUT_SERRURE = 52;

/** La porte du donjon et ses trois serrures à lettre. */
export class ScenePorte {
  private readonly fond = preparer(LARGEUR_SCENE, HAUTEUR_SCENE, (ctx) => {
    peindreSalle(ctx, 142, 3);
    const { x, y, largeur, hauteur } = PORTE;
    rect(ctx, CONTOUR, x - 9, y + 6, largeur + 18, hauteur - 6);
    rect(ctx, CONTOUR, x - 1, y - 9, largeur + 2, 16);
    rect(ctx, PIERRE.clair, x - 8, y + 7, largeur + 16, hauteur - 7);
    rect(ctx, PIERRE.clair, x, y - 8, largeur, 16);
    rect(ctx, CONTOUR, x - 1, y - 1, largeur + 2, hauteur + 1);
    rect(ctx, '#ffe8a3', x, y, largeur, hauteur);
    rect(ctx, '#ffd06b', x + 14, y + 16, largeur - 28, hauteur - 16);
  });
  private readonly battants = preparer(PORTE.largeur, PORTE.hauteur, (ctx) => {
    for (let i = 0; i < 8; i++) {
      rect(ctx, i % 2 ? BOIS.moyen : '#7d4d2a', i * 11, 0, 11, PORTE.hauteur);
      rect(ctx, BOIS.fonce, i * 11 + 10, 0, 1, PORTE.hauteur);
    }
    for (const y of [10, 62, 98]) {
      rect(ctx, CONTOUR, 0, y, PORTE.largeur, 7);
      rect(ctx, '#8a93a8', 0, y + 1, PORTE.largeur, 5);
      for (let x = 5; x < PORTE.largeur; x += 13) rect(ctx, '#dde3ee', x, y + 2, 2, 2);
    }
    rect(ctx, CONTOUR, 43, 0, 2, PORTE.hauteur);
  });
  private readonly heros: Figurine;
  private readonly banniere: string;
  private ouverture: number | null = null;

  constructor(
    personnage: Personnage,
    private readonly calme: boolean,
  ) {
    this.heros = new Figurine(personnage);
    this.banniere = couleurEnnemie(personnage);
  }

  ouvrir(maintenant: number): void {
    this.ouverture = maintenant;
  }

  peindre(ctx: Ctx, deverrouillees: number, maintenant: number): void {
    const temps = this.calme ? 0 : maintenant;
    ctx.drawImage(this.fond, 0, 0);
    for (const x of [58, 198]) peindreTorche(ctx, x, 62, temps);
    for (const x of [22, 217]) peindreBanniere(ctx, x, 36, this.banniere);
    // Trois images : fermée, entrouverte, ouverte
    const age = this.ouverture === null ? 0 : maintenant - this.ouverture;
    const image = this.ouverture === null ? 0 : Math.min(2, Math.floor(age / 260));
    const demi = PORTE.largeur / 2;
    const visible = [demi, 26, 9][image];
    ctx.drawImage(
      this.battants,
      0,
      0,
      demi,
      PORTE.hauteur,
      PORTE.x,
      PORTE.y,
      visible,
      PORTE.hauteur,
    );
    const droite = PORTE.x + PORTE.largeur - visible;
    ctx.drawImage(
      this.battants,
      demi,
      0,
      demi,
      PORTE.hauteur,
      droite,
      PORTE.y,
      visible,
      PORTE.hauteur,
    );
    if (image === 0) {
      SERRURES.forEach((x, i) => {
        rect(ctx, CONTOUR, x - 13, HAUT_SERRURE - 1, 26, 28);
        rect(ctx, i < deverrouillees ? '#ffd43b' : '#8a93a8', x - 12, HAUT_SERRURE, 24, 26);
        rect(ctx, i < deverrouillees ? '#fff8e6' : '#5d6579', x - 10, HAUT_SERRURE + 2, 20, 22);
      });
    }
    this.heros.peindre(ctx, 128, 168 - Math.max(0, Math.min(18, (age - 500) / 20)), image);
  }
}
