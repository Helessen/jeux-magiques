import { creerGarde, Figurine } from './compagnons';
import { HAUTEUR_SCENE, LARGEUR_SCENE, peindrePanneau, rect } from './decor';
import { NB_GARDES } from './gardes';
import {
  peindreBanniere,
  peindreEtoiles,
  peindreNuage,
  peindreSalle,
  peindreTorche,
} from './interieur';
import { Personnage } from './personnage';
import { preparer } from './pixels';

type Ctx = CanvasRenderingContext2D;
const SOL = 138;
const PIEDS = 166;
export const PLACES = [106, 160, 214] as const;
export const PANNEAU = { haut: 76, milieu: 89 };
export const DUREE_COUP = 450;
export const DUREE_RATE = 900;

/** Une salle de garde : trois gardes en ligne, chacun sous son nombre. */
export class SceneGardes {
  private readonly fond: HTMLCanvasElement;
  private readonly heros: Figurine;
  private readonly gardes: readonly Figurine[];
  private coup: { rang: number; debut: number; touche: boolean } | null = null;
  private readonly chutes = new Map<number, number>();
  private leves = -Infinity;

  constructor(
    personnage: Personnage,
    private readonly calme: boolean,
  ) {
    this.heros = new Figurine(personnage);
    this.gardes = Array.from({ length: NB_GARDES }, (_, i) => creerGarde(personnage, i));
    this.fond = preparer(LARGEUR_SCENE, HAUTEUR_SCENE, (ctx) => {
      peindreSalle(ctx, SOL, 47);
      for (const x of [52, 124, 178]) peindreBanniere(ctx, x, 14, this.gardes[0].couleur);
      rect(ctx, '#74677d', 78, PIEDS + 3, 164, 2);
    });
  }

  assommer(rang: number, maintenant: number): void {
    this.coup = { rang, debut: maintenant, touche: true };
    this.chutes.set(rang, maintenant + DUREE_COUP / 2);
  }

  /** Le garde a paré : l'enfant recule, un peu sonné. */
  rater(rang: number, maintenant: number): void {
    this.coup = { rang, debut: maintenant, touche: false };
  }

  relever(maintenant: number): void {
    this.chutes.clear();
    this.coup = null;
    this.leves = maintenant;
  }

  /** Le garde montré par l'aide a un panneau doré. */
  peindre(ctx: Ctx, montre: number, maintenant: number): void {
    ctx.drawImage(this.fond, 0, 0);
    for (const x of [22, 240]) peindreTorche(ctx, x, 44, this.calme ? 0 : maintenant);
    this.gardes.forEach((garde, i) => {
      const chute = this.chutes.get(i);
      if (chute !== undefined && maintenant >= chute) {
        this.peindreAssomme(ctx, garde, PLACES[i], maintenant - chute);
        return;
      }
      if (chute === undefined) peindrePanneau(ctx, PLACES[i], PANNEAU.haut, i === montre);
      const souffle = this.calme ? 0 : Math.round(Math.sin(maintenant / 380 + i * 2) * 0.6);
      const pare = this.coup?.rang === i && !this.coup.touche;
      garde.peindre(ctx, PLACES[i], PIEDS + souffle, pare ? 2 : 0);
      peindreNuage(ctx, PLACES[i], PIEDS - 18, (maintenant - this.leves) / 450);
    });
    this.peindreHeros(ctx, maintenant);
  }

  private peindreAssomme(ctx: Ctx, garde: Figurine, x: number, age: number): void {
    // Trois images : debout, penché, puis assis par terre, la tête dans les étoiles
    const bas = Math.min(2, Math.floor(age / 90)) * 7;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, LARGEUR_SCENE, PIEDS + 2);
    ctx.clip();
    garde.peindreSansArmes(ctx, x, PIEDS + bas);
    ctx.restore();
    peindreEtoiles(ctx, x, PIEDS - 38 + bas, this.calme ? 0 : age / 900);
  }

  private peindreHeros(ctx: Ctx, maintenant: number): void {
    const depart = 34;
    const age = this.coup ? maintenant - this.coup.debut : Infinity;
    const duree = this.coup?.touche ? DUREE_COUP : DUREE_RATE;
    if (!this.coup || age >= duree) {
      this.heros.peindre(ctx, depart, PIEDS + 3);
      return;
    }
    // Un bond jusqu'au garde, puis le retour
    const part = age / duree;
    const aller = 1 - Math.abs(part * 2 - 1);
    const x = depart + (PLACES[this.coup.rang] - 30 - depart) * aller;
    this.heros.peindre(ctx, x, PIEDS + 3 - aller * 10, part < 0.3 ? 1 : part < 0.65 ? 2 : 0);
    if (!this.coup.touche && part > 0.5) peindreEtoiles(ctx, x, PIEDS - 38, part);
  }
}
