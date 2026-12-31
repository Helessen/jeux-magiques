import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { intervalle } from '../moteur/hasard';
import { Bip } from '../services/bip';
import { animer, attendre, estCalme } from './animation';
import { apresLeCoup, COMBAT, QuestionCombat, VIES_DE_DEPART } from './combat';
import { HAUTEUR_SCENE, LARGEUR_SCENE } from './decor';
import { ImagePixels } from './image-pixels';
import { CHEF_VAINCU } from './paroles-chateau';
import { PartieChateau } from './partie-chateau';
import { dessinerArme } from './personnage';
import { DUREE_COUP, IMPACT, SceneChef } from './scene-chef';
import { Serie } from './serie';

/** Jeu 9 de Helessen : autant d'épées pour attaquer, autant de boucliers pour parer. */
@Component({
  selector: 'app-epreuve-chef',
  imports: [ImagePixels],
  templateUrl: './epreuve-chef.html',
  styleUrls: ['./epreuve.css', './epreuve-chef.css'],
})
export class EpreuveChef {
  protected readonly partie = inject(PartieChateau);
  private readonly bip = inject(Bip);
  private readonly toile = viewChild.required<ElementRef<HTMLCanvasElement>>('toile');
  private readonly scene = new SceneChef(this.partie.personnage(), estCalme());
  protected readonly vies = signal(VIES_DE_DEPART);
  readonly serie = new Serie<QuestionCombat, number>(COMBAT, {
    id: 'chef',
    // Le combat finit à la troisième attaque réussie, quel que soit le nombre de tours
    unEssai: true,
    derniere: ({ attaque }, juste) => attaque && juste && this.vies().chef === 1,
    fin: CHEF_VAINCU,
    reussir: ({ attaque }) => this.echanger(attaque, true),
    rater: (_, { attaque }) => this.echanger(attaque, false),
    entre: async () => {
      if (this.vies().heros > 0) return;
      // Plus de vie : après le cachot, l'enfant en retrouve trois et le chef garde ses blessures
      await this.partie.devier('cachot');
      this.vies.update(({ chef }) => ({ heros: VIES_DE_DEPART.heros, chef }));
    },
    nouvelle: () => this.prises.set(new Set()),
  });

  protected readonly armes = computed(() => intervalle(1, this.serie.question().stock));
  /** Les armes que l'enfant a mises dans son panier, dans l'ordre. */
  protected readonly prises = signal<ReadonlySet<number>>(new Set());
  protected readonly dessin = computed(() =>
    dessinerArme(this.partie.personnage(), this.serie.question().attaque),
  );
  protected readonly nomArme = computed(() =>
    this.serie.question().attaque ? 'épée' : 'bouclier',
  );
  protected readonly largeur = LARGEUR_SCENE;
  protected readonly hauteur = HAUTEUR_SCENE;

  constructor() {
    animer(this.toile, (ctx, maintenant) => this.scene.peindre(ctx, this.vies(), maintenant));
  }

  /** Un échange de coups. La vie part au moment du choc. */
  private async echanger(attaque: boolean, juste: boolean): Promise<void> {
    const coup = { par: attaque ? 'heros' : 'chef', touche: attaque === juste } as const;
    this.scene.frapper(coup, performance.now());
    await attendre(IMPACT);
    this.vies.update((vies) => apresLeCoup(vies, attaque, juste));
    await attendre(DUREE_COUP - IMPACT);
    if (this.vies().chef === 0) this.scene.vaincre(performance.now());
  }

  /** Toucher une arme la prend ; la toucher dans le panier la repose. */
  protected bouger(arme: number): void {
    if (this.serie.trouvee()) return;
    const prises = new Set(this.prises());
    const prendre = !prises.delete(arme);
    if (prendre) prises.add(arme);
    this.prises.set(prises);
    this.bip.jouer(prendre ? 700 : 350);
  }

  protected valider(): void {
    if (this.prises().size > 0) this.serie.repondre(this.prises().size);
  }
}
