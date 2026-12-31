import { Figurine } from './compagnons';
import { HAUTEUR_SCENE, HERBE, LARGEUR_SCENE, peindreCiel, PIERRE, pierres, rect } from './decor';
import { peindreNuage } from './interieur';
import { Personnage } from './personnage';
import { CONTOUR, nuancer, preparer } from './pixels';

type Ctx = CanvasRenderingContext2D;

export const DUREE_SAUT = 180;
/** La chute : la dalle cède, l'eau éclabousse, puis un nuage ramène l'enfant au départ. */
export const DUREE_CHUTE = 1700;
/** Ou bien le courant l'emporte jusqu'au cachot. */
export const DUREE_EMPORTE = 2700;
const CHUTE = { cede: 200, eclabousse: 480, nuage: 850, retour: 1100 };
const DOUVES = { gauche: 29, droite: 229, haut: 144 };
/** Le haut d'une dalle, son dessus et sa tranche. */
const DALLE = { y: 135, dessus: 12, tranche: 5 };
const LARGEUR_MAX = 32;
const PIEDS = 143;

const peindreFond = (ctx: Ctx) => {
  peindreCiel(ctx);
  // Le mur de la cour, avec ses arcades
  pierres(ctx, 0, 48, LARGEUR_SCENE, 84, 17);
  for (let x = 0; x < LARGEUR_SCENE; x += 22) {
    rect(ctx, CONTOUR, x, 39, 14, 10);
    rect(ctx, PIERRE.moyen, x + 1, 40, 12, 9);
    rect(ctx, PIERRE.clair, x + 1, 40, 12, 2);
  }
  rect(ctx, PIERRE.clair, 0, 48, LARGEUR_SCENE, 2);
  for (const x of [22, 86, 150, 214]) {
    rect(ctx, CONTOUR, x, 82, 24, 50);
    rect(ctx, CONTOUR, x + 3, 76, 18, 7);
    rect(ctx, '#4a4560', x + 2, 84, 20, 48);
    rect(ctx, '#4a4560', x + 5, 78, 14, 7);
  }
  rect(ctx, HERBE.moyen, 0, 130, LARGEUR_SCENE, 46);
  rect(ctx, HERBE.clair, 0, 130, LARGEUR_SCENE, 2);
  // Les douves
  rect(ctx, CONTOUR, DOUVES.gauche - 1, 132, DOUVES.droite - DOUVES.gauche + 2, 44);
  rect(ctx, PIERRE.fonce, DOUVES.gauche, 132, DOUVES.droite - DOUVES.gauche, 8);
  rect(ctx, '#2b8ac9', DOUVES.gauche, DOUVES.haut, DOUVES.droite - DOUVES.gauche, 36);
};

/** La cour : des dalles de couleur au-dessus de l'eau, dans l'ordre d'un motif qui se répète. */
export class SceneCour {
  private readonly fond = preparer(LARGEUR_SCENE, HAUTEUR_SCENE, peindreFond);
  private readonly heros: Figurine;
  private depart: number | null = null;
  /** La dalle choisie par erreur, et le moment où elle cède. */
  private fausse: { couleur: string; cede: number; emporte: boolean } | null = null;

  constructor(
    personnage: Personnage,
    private readonly calme: boolean,
  ) {
    this.heros = new Figurine(personnage);
  }

  /** Traverse toutes les dalles. Renvoie la durée de la course. */
  traverser(nombre: number, maintenant: number): number {
    this.depart = maintenant;
    this.fausse = null;
    return (nombre + 1) * DUREE_SAUT + 250;
  }

  /** Court jusqu'à la mauvaise dalle, qui va céder. Renvoie la durée de la course. */
  tomber(nombre: number, couleur: string, maintenant: number, emporte: boolean): number {
    const duree = nombre * DUREE_SAUT;
    this.depart = maintenant;
    this.fausse = { couleur, cede: maintenant + duree, emporte };
    return duree;
  }

  recommencer(): void {
    this.depart = null;
    this.fausse = null;
  }

  /** Les couleurs des dalles, null pour celle qui manque. */
  peindre(ctx: Ctx, dalles: readonly (string | null)[], maintenant: number): void {
    const temps = this.calme ? 0 : maintenant;
    const chute = this.fausse ? maintenant - this.fausse.cede : -1;
    if (chute >= DUREE_CHUTE && !this.fausse?.emporte) this.recommencer();
    ctx.drawImage(this.fond, 0, 0);
    this.peindreEau(ctx, temps);
    const pas = Math.min(
      LARGEUR_MAX,
      Math.floor((DOUVES.droite - DOUVES.gauche - 4) / dalles.length),
    );
    const debut = Math.round((DOUVES.gauche + DOUVES.droite - pas * dalles.length) / 2);
    const centre = (i: number) =>
      i < 0 ? 14 : i >= dalles.length ? 243 : debut + i * pas + Math.floor(pas / 2);
    dalles.forEach((couleur, i) => {
      const flotte = Math.round(Math.sin(temps / 500 + i) * 0.7);
      this.peindreDalle(ctx, centre(i), DALLE.y + flotte, pas - 2, couleur);
    });
    const dernier = centre(dalles.length - 1);

    if (this.fausse?.emporte && chute >= CHUTE.nuage) {
      this.peindreCourant(ctx, dernier, chute - CHUTE.nuage, temps);
      return;
    }
    if (this.fausse && chute >= 0) {
      this.peindreChute(ctx, dernier, pas - 2, this.fausse.couleur, chute);
      if (this.fausse.emporte) return;
      if (chute >= CHUTE.retour) this.heros.peindre(ctx, centre(-1), PIEDS);
      peindreNuage(ctx, dernier, 146, (chute - CHUTE.nuage) / 450);
      peindreNuage(ctx, centre(-1), 124, (chute - CHUTE.retour + 150) / 600);
      return;
    }
    if (this.fausse) {
      this.peindreDalle(ctx, dernier, DALLE.y, pas - 2, this.fausse.couleur);
    }
    let [x, saut, image] = [centre(-1), 0, 0];
    if (this.depart !== null) {
      const arrivee = this.fausse ? dalles.length : dalles.length + 1;
      const avance = Math.min(arrivee, (maintenant - this.depart) / DUREE_SAUT);
      const [rang, part] = [Math.floor(avance), avance % 1];
      x = centre(rang - 1) + (centre(rang) - centre(rang - 1)) * part;
      saut = Math.sin(part * Math.PI) * 13;
      // Les trois images du saut : l'appui, le vol, puis l'arrivée
      image = part > 0.2 && part < 0.8 ? 1 : 0;
    }
    this.heros.peindre(ctx, x, PIEDS - saut, image);
  }

  /** L'enfant flotte et part avec le courant, jusque sous la rive. */
  private peindreCourant(ctx: Ctx, depart: number, age: number, temps: number): void {
    const x = depart - Math.max(0, age - 150) * 0.15;
    const y = PIEDS + 23 + Math.round(Math.sin(temps / 130) * 1.5);
    ctx.save();
    ctx.beginPath();
    ctx.rect(DOUVES.gauche, 0, DOUVES.droite - DOUVES.gauche, 160);
    ctx.clip();
    this.heros.peindreSansArmes(ctx, x, y);
    ctx.restore();
    if (x < DOUVES.gauche - 8) return;
    for (const [dx, l] of [
      [-16, 32],
      [18, 14],
      [36, 8],
    ])
      rect(ctx, '#d8f1ff', Math.max(DOUVES.gauche, Math.round(x + dx)), 159, l, 2);
  }

  private peindreEau(ctx: Ctx, temps: number): void {
    for (let j = 0; j < 4; j++) {
      for (let x = DOUVES.gauche + 2; x < DOUVES.droite - 8; x += 24) {
        const vague = Math.floor(temps / 260 + j * 5 + x) % 12;
        rect(ctx, '#6bbbe8', x + vague, DOUVES.haut + 9 + j * 7, 7, 1);
      }
    }
  }

  private peindreDalle(ctx: Ctx, x: number, y: number, largeur: number, couleur: string | null) {
    const gauche = x - Math.floor(largeur / 2);
    const { dessus, tranche } = DALLE;
    if (!couleur) {
      // La place vide, à remplir
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < largeur; i += 4) {
        ctx.fillRect(gauche + i, y, 2, 1);
        ctx.fillRect(gauche + i, y + dessus + tranche - 1, 2, 1);
      }
      for (let j = 0; j < dessus + tranche; j += 4) {
        ctx.fillRect(gauche, y + j, 1, 2);
        ctx.fillRect(gauche + largeur - 1, y + j, 1, 2);
      }
      return;
    }
    rect(ctx, CONTOUR, gauche - 1, y - 1, largeur + 2, dessus + tranche + 2);
    rect(ctx, couleur, gauche, y, largeur, dessus);
    rect(ctx, nuancer(couleur, 0.4), gauche, y, largeur, 1);
    // La tranche reste de la même couleur, juste un peu plus sombre
    rect(ctx, nuancer(couleur, -0.2), gauche, y + dessus, largeur, tranche);
  }

  private peindreChute(ctx: Ctx, x: number, largeur: number, couleur: string, age: number): void {
    const tombe = Math.max(0, age - CHUTE.cede) / 350;
    const y = Math.round(tombe ** 2 * 50);
    // Sous la surface, on ne voit plus rien
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, LARGEUR_SCENE, 160);
    ctx.clip();
    this.peindreDalle(ctx, x, DALLE.y + y, largeur, couleur);
    this.heros.peindre(ctx, x, PIEDS + y, age > CHUTE.cede ? 2 : 0);
    ctx.restore();
    const eau = (age - CHUTE.eclabousse) / 450;
    if (eau <= 0 || eau >= 1) return;
    for (let i = -5; i <= 5; i++) {
      const haut = Math.sin(eau * Math.PI) * (30 - Math.abs(i) * 4);
      const goutte = Math.round(x + i * (2 + eau * 4));
      rect(ctx, '#d8f1ff', goutte, Math.round(158 - haut), 3, 4);
      rect(ctx, '#6bbbe8', goutte, Math.round(162 - haut), 2, Math.round(haut / 2));
    }
  }
}
