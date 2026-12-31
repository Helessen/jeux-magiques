import { creerGarde, Figurine } from './compagnons';
import { BOIS, HAUTEUR_SCENE, LARGEUR_SCENE, rect } from './decor';
import { peindreSalle, peindreTorche } from './interieur';
import { Personnage } from './personnage';
import { CONTOUR, preparer } from './pixels';

type Ctx = CanvasRenderingContext2D;
export const DUREE_PASSAGE = 2300;
export const DUREE_SURPRISE = 2200;
const SOL = 138;
export const TABLEAU = { haut: 38, cote: 42 };

/** Le milieu de chaque tableau, selon leur nombre. */
export const centreTableau = (i: number, nombre: number): number =>
  Math.round((LARGEUR_SCENE / nombre) * (i + 0.5));

/** Un couloir et ses tableaux : l'un d'eux cache un passage secret. */
export class ScenePassages {
  private readonly fond = preparer(LARGEUR_SCENE, HAUTEUR_SCENE, (ctx) => {
    peindreSalle(ctx, SOL, 61);
    // Des boiseries et un long tapis
    for (let x = 0; x < LARGEUR_SCENE; x += 32) {
      rect(ctx, CONTOUR, x, 100, 32, SOL - 100);
      rect(ctx, BOIS.moyen, x + 1, 101, 30, SOL - 102);
      rect(ctx, BOIS.fonce, x + 5, 107, 22, 24);
      rect(ctx, '#7d4d2a', x + 7, 109, 18, 20);
    }
    rect(ctx, BOIS.clair, 0, 100, LARGEUR_SCENE, 2);
    rect(ctx, '#8f2a3c', 0, 150, LARGEUR_SCENE, 20);
    rect(ctx, '#ffd43b', 0, 152, LARGEUR_SCENE, 1);
    rect(ctx, '#ffd43b', 0, 167, LARGEUR_SCENE, 1);
  });
  private readonly heros: Figurine;
  private readonly gardes: readonly Figurine[];
  private passage: { rang: number; debut: number; gardes: boolean } | null = null;

  constructor(
    personnage: Personnage,
    private readonly calme: boolean,
  ) {
    this.heros = new Figurine(personnage);
    this.gardes = [0, 1, 2].map((i) => creerGarde(personnage, i));
  }

  ouvrir(rang: number, maintenant: number): void {
    this.passage = { rang, debut: maintenant, gardes: false };
  }

  /** Des gardes sortent de derrière le mauvais tableau. */
  surprendre(rang: number, maintenant: number): void {
    this.passage = { rang, debut: maintenant, gardes: true };
  }

  recommencer(): void {
    this.passage = null;
  }

  /** La hauteur dont le tableau a déjà glissé, pour que son image le suive. */
  glissement(rang: number, maintenant: number): number {
    if (this.passage?.rang !== rang) return 0;
    return Math.min(3, Math.floor((maintenant - this.passage.debut) / 200)) * 14;
  }

  peindre(ctx: Ctx, nombre: number, maintenant: number): void {
    ctx.drawImage(this.fond, 0, 0);
    for (const x of [4, 252]) peindreTorche(ctx, x, 24, this.calme ? 0 : maintenant);
    let [x, y, visible] = [22, 168, true];
    if (this.passage) {
      const centre = centreTableau(this.passage.rang, nombre);
      rect(ctx, CONTOUR, centre - 19, TABLEAU.haut + 4, 38, SOL - TABLEAU.haut - 4);
      rect(ctx, '#1b1424', centre - 17, TABLEAU.haut + 6, 34, SOL - TABLEAU.haut - 6);
      for (let j = 0; j < 4; j++)
        rect(ctx, '#4a4560', centre - 17 + j * 3, SOL - 3 - j * 4, 34 - j * 6, 3);
      const age = this.passage.gardes ? 0 : maintenant - this.passage.debut - 600;
      const marche = Math.min(1, Math.max(0, age / 1000));
      const entree = Math.min(1, Math.max(0, (age - 1000) / 400));
      x = 22 + (centre - 22) * marche;
      y = 168 - entree * 32 - (marche > 0 && marche < 1 ? Math.abs(Math.sin(age / 70)) * 3 : 0);
      visible = entree < 1;
    }
    for (let i = 0; i < nombre; i++) {
      const gauche = centreTableau(i, nombre) - TABLEAU.cote / 2;
      const haut = TABLEAU.haut - this.glissement(i, maintenant);
      rect(ctx, CONTOUR, gauche - 1, haut - 1, TABLEAU.cote + 2, TABLEAU.cote + 2);
      rect(ctx, '#e0a53c', gauche, haut, TABLEAU.cote, TABLEAU.cote);
      rect(ctx, '#ffd98a', gauche, haut, TABLEAU.cote, 2);
      rect(ctx, '#ad7420', gauche + 3, haut + 3, TABLEAU.cote - 6, TABLEAU.cote - 6);
      rect(ctx, '#fff8e6', gauche + 4, haut + 4, TABLEAU.cote - 8, TABLEAU.cote - 8);
    }
    if (this.passage?.gardes) {
      this.peindreGardes(ctx, nombre, maintenant - this.passage.debut - 500);
      y -= this.calme
        ? 0
        : Math.abs(Math.sin(Math.min(1, (maintenant - this.passage.debut) / 500) * Math.PI)) * 8;
    }
    if (visible) this.heros.peindre(ctx, x, y);
  }

  /** Un par un, ils franchissent le passage et se mettent en ligne. */
  private peindreGardes(ctx: Ctx, nombre: number, age: number): void {
    const centre = centreTableau(this.passage!.rang, nombre);
    this.gardes.forEach((garde, i) => {
      const part = Math.min(1, (age - i * 300) / 500);
      if (part <= 0) return;
      const place = Math.min(226, Math.max(92, centre)) + (i - 1) * 32;
      const saut = this.calme || part === 1 ? 0 : Math.abs(Math.sin(part * 9)) * 3;
      garde.peindre(ctx, centre + (place - centre) * part, SOL + 2 + 24 * part - saut);
    });
  }
}
