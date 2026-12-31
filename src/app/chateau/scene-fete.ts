import { dessinerPrincesse, enToile, Figurine } from './compagnons';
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
import { peindreConfettis } from './interieur';
import { Personnage } from './personnage';
import { preparer } from './pixels';

/** Le château est pris : l'emblème de l'enfant flotte sur les tours, et tout le monde fait la fête. */
export class SceneFete {
  private readonly fond = preparer(LARGEUR_SCENE, HAUTEUR_SCENE, peindreCiel);
  private readonly murs = preparer(LARGEUR_SCENE, HAUTEUR_SCENE, (ctx) => {
    peindreChateau(ctx);
    peindreSol(ctx);
  });
  private readonly gardes: readonly HTMLCanvasElement[];
  private readonly princesse = enToile(dessinerPrincesse());
  private readonly heros: Figurine;
  private debut: number | null = null;

  constructor(
    personnage: Personnage,
    private readonly calme: boolean,
  ) {
    this.heros = new Figurine(personnage);
    this.gardes = CENTRES_ARCHERS.map((_, i) =>
      enToile(dessinerEnnemi(i, false, couleurEnnemie(personnage))),
    );
  }

  peindre(ctx: CanvasRenderingContext2D, maintenant: number): void {
    this.debut ??= maintenant;
    const age = maintenant - this.debut;
    const temps = this.calme ? 0 : maintenant;
    ctx.drawImage(this.fond, 0, 0);
    // Les drapeaux montent en haut des tours
    const monte = Math.min(1, age / 1200) * 9;
    for (const x of [76, 228]) {
      peindreMat(ctx, x, 4, 20);
      peindreDrapeau(
        ctx,
        x + 2,
        Math.round(14 - monte),
        this.heros.couleur,
        temps / 260,
        this.heros.embleme,
      );
    }
    this.gardes.forEach((garde, i) => {
      const saut = Math.abs(Math.sin(temps / 210 + i)) * 4;
      ctx.drawImage(
        garde,
        CENTRES_ARCHERS[i] - Math.floor(LARGEUR_ENNEMI / 2),
        Math.round(HAUT_DU_MUR - 21 - saut),
      );
    });
    ctx.drawImage(this.murs, 0, 0);
    this.peindreFeux(ctx, temps);
    const saut = Math.abs(Math.sin(temps / 190)) * 5;
    ctx.drawImage(this.princesse, 158, Math.round(129 - Math.abs(Math.cos(temps / 190)) * 4));
    this.heros.peindre(ctx, 130, 170 - saut, 2);
    // Les confettis retombent sans fin
    peindreConfettis(ctx, this.calme ? 1500 : age % 5200);
  }

  private peindreFeux(ctx: CanvasRenderingContext2D, temps: number): void {
    [
      [36, 26, '#ff6b6b'],
      [150, 30, '#ffd43b'],
      [196, 22, '#f783ac'],
    ].forEach(([x, y, couleur], n) => {
      const part = ((temps / 1300 + n * 0.37) % 1) * 1.2;
      if (part > 1) return;
      ctx.fillStyle = couleur as string;
      for (let i = 0; i < 14; i++) {
        const angle = (i * Math.PI * 2) / 14;
        const loin = part * (i % 2 ? 20 : 13);
        ctx.fillRect(
          Math.round(+x + Math.cos(angle) * loin),
          Math.round(+y + Math.sin(angle) * loin),
          2,
          2,
        );
      }
    });
  }
}
