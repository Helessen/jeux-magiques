import {
  CENTRES_ARCHERS,
  HAUTEUR_SCENE,
  HAUT_DU_MUR,
  LARGEUR_SCENE,
  peindreChateau,
  peindreCiel,
  peindreDrapeau,
  peindreMat,
  peindreNuage,
  peindrePanneau,
  peindreSol,
} from './decor';
import { couleurEnnemie } from './couleurs-chateau';
import { dessinerEnnemi, LARGEUR_ENNEMI } from './ennemi';
import { peindreConfettis } from './interieur';
import { dessinerEmbleme, dessinerPersonnage, Personnage, TENUES } from './personnage';
import { CONTOUR, peindre, preparer } from './pixels';

export const DUREE_VOL = 750;
export const DUREE_CHUTE = 900;

const HERO = { x: 13, y: 134 };
const ARC = { x: 46, y: 152 };
const HAUT_ARCHER = HAUT_DU_MUR - 21;
export const HAUT_PANNEAU = 30;
/** Une flèche ratée se plante dans le mur, juste sous son archer. */
const PLANTEE = HAUT_DU_MUR + 4;

interface Vol {
  cible: number;
  juste: boolean;
  depart: number;
}

/** Ce que l'écran demande de dessiner. */
export interface VueScene {
  touches: readonly boolean[];
  cible: number;
  fleches: number;
  gagnee: boolean;
}

/** Dessine l'épreuve à un instant donné. Les règles sont ailleurs : ici, il n'y a que des images. */
export class SceneArchers {
  private readonly ciel = preparer(LARGEUR_SCENE, HAUTEUR_SCENE, peindreCiel);
  private readonly murs = preparer(LARGEUR_SCENE, HAUTEUR_SCENE, (ctx) => {
    peindreChateau(ctx);
    peindreSol(ctx);
  });
  private readonly heros: HTMLCanvasElement;
  private readonly embleme: HTMLCanvasElement;
  private readonly ennemis: readonly (readonly HTMLCanvasElement[])[];
  private readonly couleurEnnemie: string;
  private readonly couleur: string;
  private vol: Vol | null = null;
  private readonly chutes = new Map<number, number>();
  private readonly ratees: { x: number; y: number }[] = [];
  private victoire: number | null = null;

  /** Calme : sans les mouvements de fond, pour ceux qui ont réduit les animations. */
  constructor(
    personnage: Personnage,
    private readonly calme: boolean,
  ) {
    const dessin = dessinerPersonnage(personnage);
    const embleme = dessinerEmbleme(personnage.embleme);
    this.heros = preparer(dessin.largeur, dessin.hauteur, (ctx) => peindre(ctx, dessin));
    this.embleme = preparer(7, 7, (ctx) => peindre(ctx, embleme));
    this.couleur = TENUES[personnage.tenue].couleur;
    this.couleurEnnemie = couleurEnnemie(personnage);
    this.ennemis = CENTRES_ARCHERS.map((_, i) =>
      [false, true].map((touche) => {
        const dessin = dessinerEnnemi(i, touche, this.couleurEnnemie);
        return preparer(dessin.largeur, dessin.hauteur, (ctx) => peindre(ctx, dessin));
      }),
    );
  }

  get enVol(): boolean {
    return this.vol !== null;
  }

  lancer(cible: number, juste: boolean, maintenant: number): void {
    this.vol = { cible, juste, depart: maintenant };
  }

  /** La flèche est arrivée : l'archer tombe, ou la flèche reste dans le mur. */
  arriver(maintenant: number): void {
    if (!this.vol) return;
    const { cible, juste } = this.vol;
    if (juste) this.chutes.set(cible, maintenant);
    else {
      const rang = this.ratees.length;
      this.ratees.push({
        x: CENTRES_ARCHERS[cible] - 6 + ((rang * 5) % 13),
        y: PLANTEE + (rang % 3) * 2,
      });
    }
    this.vol = null;
  }

  peindre(ctx: CanvasRenderingContext2D, vue: VueScene, maintenant: number): void {
    const temps = this.calme ? 0 : maintenant;
    ctx.drawImage(this.ciel, 0, 0);
    for (const [depart, y, vitesse] of [
      [10, 12, 0.004],
      [130, 6, 0.0025],
      [220, 18, 0.003],
    ]) {
      const tour = LARGEUR_SCENE + 40;
      peindreNuage(ctx, Math.round(((depart + temps * vitesse) % tour) - 35), y);
    }
    this.peindreDrapeaux(ctx, temps);
    vue.touches.forEach((touche, i) => {
      if (!touche && !this.chutes.has(i))
        peindrePanneau(ctx, CENTRES_ARCHERS[i], HAUT_PANNEAU, i === vue.cible);
      this.peindreArcher(ctx, i, touche, maintenant, temps);
    });
    ctx.drawImage(this.murs, 0, 0);
    for (const { x, y } of this.ratees) this.peindreFleche(ctx, x, y, 0.8, -0.6);
    // L'enfant a planté son drapeau, avec son emblème, à côté de lui
    peindreMat(ctx, 5, 116, 54);
    peindreDrapeau(ctx, 7, 117, this.couleur, temps / 260, this.embleme);
    this.peindreHeros(ctx, vue, temps);
    this.peindreVol(ctx, maintenant);
    this.peindreCarquois(ctx, vue.fleches);
    if (vue.gagnee) {
      this.victoire ??= maintenant;
      peindreConfettis(ctx, maintenant - this.victoire);
    }
  }

  private peindreDrapeaux(ctx: CanvasRenderingContext2D, temps: number): void {
    for (const x of [76, 228]) {
      peindreMat(ctx, x, 4, 20);
      peindreDrapeau(ctx, x + 2, 5, this.couleurEnnemie, temps / 260);
    }
  }

  private peindreArcher(
    ctx: CanvasRenderingContext2D,
    i: number,
    touche: boolean,
    maintenant: number,
    temps: number,
  ): void {
    const gauche = CENTRES_ARCHERS[i] - Math.floor(LARGEUR_ENNEMI / 2);
    const chute = this.chutes.get(i);
    if (chute === undefined) {
      if (touche) return;
      const souffle = Math.round(Math.sin(temps / 420 + i * 2) * 0.6);
      ctx.drawImage(this.ennemis[i][0], gauche, HAUT_ARCHER + souffle);
      return;
    }
    const part = (maintenant - chute) / DUREE_CHUTE;
    if (part >= 1) return;
    // Un petit saut de surprise, puis il disparaît derrière le mur
    const y = part < 0.3 ? -Math.sin((part / 0.3) * Math.PI) * 6 : ((part - 0.3) / 0.7) ** 2 * 34;
    ctx.drawImage(this.ennemis[i][1], gauche, Math.round(HAUT_ARCHER + y));
    ctx.fillStyle = '#ffd43b';
    for (let n = 0; n < 5; n++) {
      const angle = part * 7 + (n * Math.PI * 2) / 5;
      const [ex, ey] = [
        CENTRES_ARCHERS[i] + Math.cos(angle) * 14,
        HAUT_ARCHER + 4 + Math.sin(angle) * 5,
      ];
      ctx.fillRect(Math.round(ex) - 1, Math.round(ey), 3, 1);
      ctx.fillRect(Math.round(ex), Math.round(ey) - 1, 1, 3);
    }
  }

  private peindreHeros(ctx: CanvasRenderingContext2D, vue: VueScene, temps: number): void {
    const saut = vue.gagnee ? Math.round(Math.abs(Math.sin(temps / 170)) * 5) : 0;
    ctx.fillStyle = 'rgb(43 29 46 / 25%)';
    ctx.fillRect(HERO.x + 3, 169, 22, 3);
    ctx.drawImage(this.heros, HERO.x, HERO.y - saut);
    this.peindreArc(ctx, saut, !this.vol && vue.fleches > 0 && !vue.gagnee);
  }

  /** L'arc, tenu à bout de bras, avec sa flèche prête à partir. */
  private peindreArc(ctx: CanvasRenderingContext2D, saut: number, armee: boolean): void {
    const y = ARC.y - saut;
    const courbe = [0, 2, 3, 4, 5, 5, 6, 6, 6, 6, 6, 5, 5, 4, 3, 2, 0];
    courbe.forEach((dx, i) => {
      ctx.fillStyle = CONTOUR;
      ctx.fillRect(38 + dx, y - 9 + i, 4, 1);
      ctx.fillStyle = i > 6 && i < 10 ? '#ffd43b' : '#a9713f';
      ctx.fillRect(39 + dx, y - 9 + i, 2, 1);
      const corde = armee ? -Math.round((8 - Math.abs(8 - i)) * 0.6) : 0;
      ctx.fillStyle = '#fff8e6';
      if (i > 0 && i < 16) ctx.fillRect(39 + corde, y - 9 + i, 1, 1);
    });
    if (armee) this.peindreFleche(ctx, 50, y - 1, 1, 0);
  }

  private peindreVol(ctx: CanvasRenderingContext2D, maintenant: number): void {
    if (!this.vol) return;
    const { cible, juste, depart } = this.vol;
    const part = Math.min(1, (maintenant - depart) / DUREE_VOL);
    const arrivee = { x: CENTRES_ARCHERS[cible], y: juste ? HAUT_ARCHER + 14 : PLANTEE };
    const [dx, dy] = [arrivee.x - ARC.x, arrivee.y - ARC.y];
    const hauteur = 46;
    const x = ARC.x + dx * part;
    const y = ARC.y + dy * part - hauteur * 4 * part * (1 - part);
    // La flèche suit sa trajectoire : elle monte, puis pique vers la cible
    const [vx, vy] = [dx, dy - hauteur * 4 * (1 - 2 * part)];
    const norme = Math.hypot(vx, vy);
    this.peindreFleche(ctx, x, y, vx / norme, vy / norme);
  }

  /** Une flèche dont la pointe est en (x, y) et qui va dans la direction (dx, dy). */
  private peindreFleche(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    dx: number,
    dy: number,
  ): void {
    const point = (recul: number, cote: number, couleur: string, taille = 1) => {
      ctx.fillStyle = couleur;
      ctx.fillRect(
        Math.round(x - dx * recul - dy * cote),
        Math.round(y - dy * recul + dx * cote),
        taille,
        taille,
      );
    };
    for (let i = 2; i < 13; i++) point(i, 0, '#6b4226', 2);
    for (const cote of [-1, 0, 1]) point(2, cote, '#4a5568', 2);
    point(0, 0, '#4a5568', 2);
    for (let i = 11; i < 15; i++) for (const cote of [-2, 2]) point(i, cote, this.couleur, 2);
  }

  /** Les flèches qui restent, à compter en bas de l'écran. */
  private peindreCarquois(ctx: CanvasRenderingContext2D, fleches: number): void {
    for (let i = 0; i < fleches; i++) this.peindreFleche(ctx, 58 + i * 9, 155, 0, -1);
  }
}
