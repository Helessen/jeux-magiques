import { Figurine } from './compagnons';
import { HAUTEUR_SCENE, LARGEUR_SCENE, PIERRE, pierres, rect } from './decor';
import { peindreEtoiles, peindreSalle, peindreTorche } from './interieur';
import { Personnage } from './personnage';
import { CONTOUR, preparer } from './pixels';

type Ctx = CanvasRenderingContext2D;
const DUREE_SAUT = 260;
const DUREE_GLISSADE = 600;
const DUREE_TRAPPE = 900;
const ESCALIER = { gauche: 48, droite: 252, haut: 142 };
const SOL = 170;

/** La place d'une marche, la première tout en bas à gauche. */
export const marche = (i: number, nombre: number): { x: number; y: number; largeur: number } => {
  // Un long escalier a des marches plus étroites et plus basses
  const largeur = Math.min(34, Math.floor((ESCALIER.droite - ESCALIER.gauche) / nombre));
  const pas = Math.min(14, Math.floor(84 / nombre));
  return { x: ESCALIER.gauche + i * largeur, y: ESCALIER.haut - i * pas, largeur };
};

/** L'escalier de la tour : on monte dans l'ordre des nombres, ou l'on glisse jusqu'en bas. */
export class SceneMarches {
  private readonly fonds = new Map<number, HTMLCanvasElement>();
  private readonly heros: Figurine;
  private mouvement: { debut: number; vers: number; glisse: boolean; trappe: boolean } | null =
    null;

  constructor(
    personnage: Personnage,
    private readonly calme: boolean,
  ) {
    this.heros = new Figurine(personnage);
  }

  /** Monte jusqu'en haut. Renvoie la durée de la montée. */
  monter(nombre: number, maintenant: number): number {
    this.mouvement = { debut: maintenant, vers: nombre, glisse: false, trappe: false };
    return nombre * DUREE_SAUT + 300;
  }

  /** La marche cède : l'enfant redescend en glissant. Une trappe peut l'attendre en bas. Renvoie la durée. */
  glisser(rang: number, maintenant: number, trappe = false): number {
    this.mouvement = { debut: maintenant, vers: rang + 1, glisse: true, trappe };
    return (rang + 1) * DUREE_SAUT + DUREE_GLISSADE + (trappe ? DUREE_TRAPPE : 0);
  }

  recommencer(): void {
    this.mouvement = null;
  }

  peindre(ctx: Ctx, nombre: number, manquante: number, maintenant: number): void {
    ctx.drawImage(this.fond(nombre), 0, 0);
    peindreTorche(ctx, 24, 70, this.calme ? 0 : maintenant);
    peindreTorche(ctx, 120, 34, this.calme ? 0 : maintenant);
    if (manquante >= 0) {
      const { x, y, largeur } = marche(manquante, nombre);
      rect(ctx, '#ffd43b', x + 1, y + 2, largeur - 2, 26);
      rect(ctx, '#fff8e6', x + 3, y + 4, largeur - 6, 22);
    }
    const pieds = (rang: number) => {
      if (rang <= 0) return { x: 24, y: SOL };
      const { x, y, largeur } = marche(rang - 1, nombre);
      return { x: x + largeur / 2, y };
    };
    let [{ x, y }, image] = [pieds(0), 0];
    if (this.mouvement) {
      const { debut, vers, glisse, trappe } = this.mouvement;
      const avance = (maintenant - debut) / DUREE_SAUT;
      if (avance < vers) {
        const [depart, arrivee, part] = [
          pieds(Math.floor(avance)),
          pieds(Math.floor(avance) + 1),
          avance % 1,
        ];
        x = depart.x + (arrivee.x - depart.x) * part;
        y = depart.y + (arrivee.y - depart.y) * part - Math.sin(part * Math.PI) * 14;
        image = part > 0.2 && part < 0.8 ? 1 : 0;
      } else if (!glisse) {
        ({ x, y } = pieds(vers));
        image = 2;
      } else {
        const part = (maintenant - debut - vers * DUREE_SAUT) / DUREE_GLISSADE;
        if (trappe && part > 0.6) {
          rect(ctx, CONTOUR, 5, SOL - 5, 38, 9);
          rect(ctx, '#120c1a', 7, SOL - 4, 34, 7);
        }
        if (part >= 1 && trappe) {
          this.peindreTrappe(ctx, (part - 1) * DUREE_GLISSADE);
          return;
        }
        if (part >= 1) this.mouvement = null;
        else {
          const depart = pieds(vers);
          x = depart.x + (24 - depart.x) * part;
          y = depart.y + (SOL - depart.y) * part;
          image = 1;
          peindreEtoiles(ctx, x, y - 38, part);
        }
      }
    }
    this.heros.peindre(ctx, x, y, image);
  }

  /** L'enfant disparaît dans la trappe. */
  private peindreTrappe(ctx: Ctx, age: number): void {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, LARGEUR_SCENE, SOL + 1);
    ctx.clip();
    this.heros.peindre(ctx, 24, SOL + Math.max(0, age - 150) ** 2 / 4000, 1);
    ctx.restore();
  }

  private fond(nombre: number): HTMLCanvasElement {
    let fond = this.fonds.get(nombre);
    if (!fond) {
      fond = preparer(LARGEUR_SCENE, HAUTEUR_SCENE, (ctx) => {
        peindreSalle(ctx, SOL - 2, 29);
        // La fenêtre de la tour, sur le ciel
        rect(ctx, CONTOUR, 66, 40, 22, 40);
        rect(ctx, '#83c8f5', 68, 42, 18, 36);
        rect(ctx, '#ffffff', 70, 58, 9, 3);
        rect(ctx, CONTOUR, 76, 42, 2, 36);
        for (let i = 0; i < nombre; i++) {
          const { x, y, largeur } = marche(i, nombre);
          rect(ctx, CONTOUR, x - 1, y - 1, largeur + 2, HAUTEUR_SCENE - y);
          pierres(ctx, x, y, largeur, HAUTEUR_SCENE - y, 40 + i);
          rect(ctx, PIERRE.clair, x, y, largeur, 2);
          rect(ctx, '#d9d6e3', x + 3, y + 4, largeur - 6, 22);
        }
      });
      this.fonds.set(nombre, fond);
    }
    return fond;
  }
}
