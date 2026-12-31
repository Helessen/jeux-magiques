import { creerChef, Figurine } from './compagnons';
import { Vies } from './combat';
import { BOIS, HAUTEUR_SCENE, LARGEUR_SCENE, rect } from './decor';
import {
  peindreBanniere,
  peindreConfettis,
  peindreEclats,
  peindreEtoiles,
  peindreSalle,
  peindreTorche,
} from './interieur';
import { Personnage } from './personnage';
import { CONTOUR, preparer } from './pixels';

type Ctx = CanvasRenderingContext2D;
/** Un coup d'épée tient en trois images : l'élan, le pas en avant, le coup. */
const IMAGE = 150;
/** Le moment où l'épée touche, ou manque. */
export const IMPACT = IMAGE * 2;
export const DUREE_COUP = IMAGE * 2 + 650;
const SOL = 160;
const PLACE = { heros: 72, chef: 184 };

/** Qui frappe, et si le coup porte. */
export interface Coup {
  par: 'heros' | 'chef';
  touche: boolean;
}

/** La grande salle : l'enfant et le chef des méchants, chacun son tour. */
export class SceneChef {
  private readonly fond = preparer(LARGEUR_SCENE, HAUTEUR_SCENE, (ctx) => {
    peindreSalle(ctx, 140, 77);
    // Le trône, au fond
    rect(ctx, CONTOUR, 111, 64, 34, 78);
    rect(ctx, '#e0a53c', 112, 65, 32, 76);
    rect(ctx, '#8f2a3c', 116, 71, 24, 46);
    rect(ctx, CONTOUR, 105, 114, 46, 8);
    rect(ctx, BOIS.clair, 106, 115, 44, 6);
    for (const x of [111, 139]) rect(ctx, '#ffd43b', x, 58, 6, 8);
    rect(ctx, '#8f2a3c', 20, 148, 216, 22);
    rect(ctx, '#ffd43b', 20, 150, 216, 1);
    rect(ctx, '#ffd43b', 20, 167, 216, 1);
  });
  private readonly heros: Figurine;
  private readonly chef: Figurine;
  private coup: (Coup & { debut: number }) | null = null;
  private vaincu: number | null = null;

  constructor(
    personnage: Personnage,
    private readonly calme: boolean,
  ) {
    this.heros = new Figurine(personnage);
    this.chef = creerChef(personnage);
  }

  frapper(coup: Coup, maintenant: number): void {
    this.coup = { ...coup, debut: maintenant };
  }

  vaincre(maintenant: number): void {
    this.vaincu = maintenant;
  }

  peindre(ctx: Ctx, vies: Vies, maintenant: number): void {
    const temps = this.calme ? 0 : maintenant;
    ctx.drawImage(this.fond, 0, 0);
    for (const x of [92, 164]) peindreTorche(ctx, x, 60, temps);
    peindreBanniere(ctx, 30, 40, this.heros.couleur, this.heros.embleme);
    peindreBanniere(ctx, 209, 40, this.chef.couleur, this.chef.embleme);
    for (let i = 0; i < 3; i++) {
      this.peindreCoeur(ctx, 20 + i * 14, 14, i < vies.heros);
      this.peindreCoeur(ctx, 202 + i * 14, 14, i < vies.chef);
    }

    const souffle = Math.round(Math.sin(temps / 380) * 0.6);
    const heros = { x: PLACE.heros, image: 0, saut: 0, visible: true };
    const chef = { x: PLACE.chef, image: 0, saut: 0, visible: true };
    const age = this.coup ? maintenant - this.coup.debut : DUREE_COUP;
    if (this.coup && age < DUREE_COUP) {
      const { par, touche } = this.coup;
      const [celui, autre, sens] = par === 'heros' ? [heros, chef, 1] : [chef, heros, -1];
      const image = Math.min(2, Math.floor(age / IMAGE));
      // L'épée se lève, puis s'abat vers l'autre
      celui.x += [0, 34, 74][image] * sens;
      celui.image = [2, 2, 1][image];
      const apres = (age - IMPACT) / (DUREE_COUP - IMPACT);
      if (image === 2) {
        if (touche) {
          autre.x += this.calme ? 0 : Math.round(Math.min(1, apres * 4) * 12) * sens;
          autre.visible = this.calme || Math.floor(age / 70) % 2 === 0;
        } else if (par === 'heros') {
          // Le chef saute en arrière : l'épée ne coupe que du vent
          autre.x += Math.round(Math.min(1, apres * 3) * 26);
          autre.saut = Math.sin(Math.min(1, apres * 3) * Math.PI) * 12;
        }
      }
    }
    if (this.vaincu === null) {
      if (chef.visible) this.chef.peindre(ctx, chef.x, SOL + souffle - chef.saut, chef.image);
    } else {
      // Il s'enfuit en courant, tout étourdi
      const fuite = maintenant - this.vaincu;
      const x = PLACE.chef + Math.max(0, fuite - 300) * 0.09;
      this.chef.peindre(ctx, x, SOL - (this.calme ? 0 : Math.abs(Math.sin(fuite / 80)) * 4), 1);
      if (x < 290) peindreEtoiles(ctx, x, SOL - 42, fuite / 900);
      heros.image = 2;
    }
    if (heros.visible) this.heros.peindre(ctx, heros.x, SOL + 6 - souffle, heros.image);
    if (this.coup && age >= IMPACT && age < IMPACT + 400) this.peindreChoc(ctx, this.coup, age);
    if (this.vaincu !== null) peindreConfettis(ctx, maintenant - this.vaincu);
  }

  private peindreChoc(ctx: Ctx, { par, touche }: Coup, age: number): void {
    const part = (age - IMPACT) / 400;
    if (touche) peindreEclats(ctx, par === 'heros' ? PLACE.chef : PLACE.heros, SOL - 16, part);
    else if (par === 'chef') {
      // Un grand bouclier arrête le coup
      const [x, y] = [PLACE.heros + 14, SOL - 28];
      rect(ctx, CONTOUR, x - 1, y - 1, 9, 26);
      rect(ctx, this.heros.couleur, x, y, 7, 24);
      rect(ctx, '#ffffff', x, y, 2, 24);
      peindreEclats(ctx, x + 8, y + 10, part);
    } else {
      for (let i = 0; i < 3; i++) {
        rect(ctx, '#ffffff', PLACE.chef - 14 + i * 5, SOL - 30 + i * 9, 14 - i * 3, 1);
      }
    }
  }

  private peindreCoeur(ctx: Ctx, x: number, y: number, plein: boolean): void {
    const forme = ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'];
    forme.forEach((rangee, j) =>
      [...rangee].forEach((c, i) => {
        if (c === 'x') rect(ctx, CONTOUR, x + i - 1, y + j - 1, 3, 3);
      }),
    );
    forme.forEach((rangee, j) =>
      [...rangee].forEach((c, i) => {
        if (c === 'x') rect(ctx, plein ? '#ff6b6b' : '#5d5776', x + i, y + j, 1, 1);
      }),
    );
  }
}
