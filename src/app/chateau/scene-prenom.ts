import {
  CENTRES_ARCHERS,
  HAUTEUR_SCENE,
  HAUT_DU_MUR,
  LARGEUR_SCENE,
  peindreChateau,
  peindreCiel,
  peindreDrapeau,
  peindreMat,
  peindreSol,
} from './decor';
import { couleurEnnemie } from './couleurs-chateau';
import { dessinerEnnemi, LARGEUR_ENNEMI } from './ennemi';
import {
  CRI,
  dessinerEmbleme,
  dessinerPersonnage,
  MARGE_ARMES,
  Personnage,
  TENUES,
} from './personnage';
import { peindre, preparer } from './pixels';

/** Le temps de chacune des trois images du cri de guerre. */
export const DUREE_IMAGE = 170;
const PIEDS = { x: 139, y: 134 };

/** Devant le château, l'enfant se présente, puis lève son épée. */
export class ScenePrenom {
  private readonly fond = preparer(LARGEUR_SCENE, HAUTEUR_SCENE, peindreCiel);
  private readonly murs = preparer(LARGEUR_SCENE, HAUTEUR_SCENE, (ctx) => {
    peindreChateau(ctx);
    peindreSol(ctx);
  });
  private readonly ennemis: readonly (readonly HTMLCanvasElement[])[];
  private readonly couleurEnnemie: string;
  private readonly poses: HTMLCanvasElement[];
  private readonly embleme: HTMLCanvasElement;
  private readonly couleur: string;
  /** Le début du cri, ou null. Un petit élan salue aussi chaque bonne lettre. */
  private cri: number | null = null;
  private salut = -Infinity;

  constructor(
    personnage: Personnage,
    private readonly calme: boolean,
  ) {
    this.poses = CRI.map((pose) => {
      const dessin = dessinerPersonnage(personnage, pose);
      return preparer(dessin.largeur, dessin.hauteur, (ctx) => peindre(ctx, dessin));
    });
    const embleme = dessinerEmbleme(personnage.embleme);
    this.embleme = preparer(7, 7, (ctx) => peindre(ctx, embleme));
    this.couleur = TENUES[personnage.tenue].couleur;
    this.couleurEnnemie = couleurEnnemie(personnage);
    this.ennemis = CENTRES_ARCHERS.map((_, i) =>
      [false, true].map((surpris) => {
        const dessin = dessinerEnnemi(i, surpris, this.couleurEnnemie);
        return preparer(dessin.largeur, dessin.hauteur, (ctx) => peindre(ctx, dessin));
      }),
    );
  }

  saluer(maintenant: number): void {
    this.salut = maintenant;
  }

  crier(maintenant: number): void {
    this.cri = maintenant;
  }

  peindre(ctx: CanvasRenderingContext2D, maintenant: number): void {
    const temps = this.calme ? 0 : maintenant;
    ctx.drawImage(this.fond, 0, 0);
    for (const x of [76, 228]) {
      peindreMat(ctx, x, 4, 20);
      peindreDrapeau(ctx, x + 2, 5, this.couleurEnnemie, temps / 260);
    }
    const image = this.image(maintenant);
    CENTRES_ARCHERS.forEach((centre, i) => {
      const peur = this.cri !== null && image === 2;
      const tremble = peur && !this.calme ? Math.round(Math.sin(maintenant / 40 + i)) : 0;
      ctx.drawImage(
        this.ennemis[i][peur ? 1 : 0],
        centre - Math.floor(LARGEUR_ENNEMI / 2) + tremble,
        HAUT_DU_MUR - 21,
      );
    });
    ctx.drawImage(this.murs, 0, 0);
    peindreMat(ctx, 108, 116, 54);
    peindreDrapeau(ctx, 110, 117, this.couleur, temps / 260, this.embleme);
    ctx.fillStyle = 'rgb(43 29 46 / 25%)';
    ctx.fillRect(PIEDS.x + 3, 169, 22, 3);
    ctx.drawImage(this.poses[image], PIEDS.x - MARGE_ARMES.x, PIEDS.y - MARGE_ARMES.y);
  }

  private image(maintenant: number): number {
    if (this.cri !== null) return Math.min(2, Math.floor((maintenant - this.cri) / DUREE_IMAGE));
    return maintenant - this.salut < DUREE_IMAGE * 1.5 ? 1 : 0;
  }
}
