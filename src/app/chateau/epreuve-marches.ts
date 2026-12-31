import { Component, computed, ElementRef, inject, viewChild } from '@angular/core';
import { QuestionChemin } from '../exercices/chemin';
import { PartieEnCours } from '../services/partie-en-cours';
import { CartesReponse } from '../vues/cartes-reponse';
import { animer, attendre, estCalme } from './animation';
import { HAUTEUR_SCENE, LARGEUR_SCENE } from './decor';
import {
  AU_CACHOT_EN_GLISSANT,
  EN_HAUT,
  ET_MAINTENANT,
  QUEL_CHIFFRE,
  QUEL_NOMBRE,
} from './paroles-chateau';
import { MARCHES } from './marches';
import { PartieChateau } from './partie-chateau';
import { marche, SceneMarches } from './scene-marches';
import { Serie } from './serie';

/** Jeu 6 : le nombre qui manque sur l'escalier. Avec un autre, la marche glisse. */
@Component({
  selector: 'app-epreuve-marches',
  imports: [CartesReponse],
  providers: [{ provide: PartieEnCours, useFactory: () => inject(EpreuveMarches).serie }],
  template: `
    <button class="consigne" (click)="serie.repeter()">
      🔊
      {{
        serie.gagnee()
          ? 'Tu es en haut de la tour !'
          : (serie.aideEcrite() ?? serie.consigne().ecrite)
      }}
    </button>
    <div class="scene">
      <div class="a-l-echelle dimensions">
        <div class="tableau">
          <canvas #toile aria-hidden="true" [width]="largeur" [height]="hauteur"></canvas>
          @for (m of marches(); track m.nombre) {
            <span
              class="etiquette nombre"
              [class.eclaire]="serie.etape()?.cible === m.nombre"
              [style.left.%]="m.gauche"
              [style.top.%]="m.haut"
              >{{ m.cachee ? '?' : m.nombre }}</span
            >
          }
        </div>
        <div class="reponses">
          @if (!serie.gagnee()) {
            <app-cartes-reponse
              [choix]="serie.question().choix"
              [bonne]="serie.question().manquant"
            />
          }
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./epreuve.css', './reponses.css'],
  styles: `
    .nombre {
      font-size: calc(62 * var(--u));
    }
  `,
})
export class EpreuveMarches {
  protected readonly partie = inject(PartieChateau);
  private readonly toile = viewChild.required<ElementRef<HTMLCanvasElement>>('toile');
  private readonly scene = new SceneMarches(this.partie.personnage(), estCalme());
  readonly serie = new Serie<QuestionChemin, number>(MARCHES, {
    id: 'marches',
    consigne: (question) => {
      const { ecrite } = MARCHES.consigne(question);
      return { ecrite, parlee: [ecrite.includes('chiffre') ? QUEL_CHIFFRE : QUEL_NOMBRE] };
    },
    fin: EN_HAUT,
    consigneCourte: () => [ET_MAINTENANT],
    reussir: ({ suite }) => attendre(this.scene.monter(suite.length, performance.now())),
    rater: (_, { suite, manquant }) =>
      attendre(this.scene.glisser(suite.indexOf(manquant), performance.now())),
    detour: {
      vers: 'cachot',
      erreurs: 2,
      paroles: () => [AU_CACHOT_EN_GLISSANT],
      partir: (_, { suite, manquant }) =>
        attendre(this.scene.glisser(suite.indexOf(manquant), performance.now(), true)),
    },
    // Il reste en haut jusqu'à ce que le nouvel escalier apparaisse
    nouvelle: () => this.scene.recommencer(),
  });
  protected readonly marches = computed(() => {
    const { suite, manquant } = this.serie.question();
    return suite.map((nombre, i) => {
      const { x, y, largeur } = marche(i, suite.length);
      return {
        nombre,
        cachee: nombre === manquant && !this.serie.trouvee(),
        gauche: ((x + largeur / 2) / LARGEUR_SCENE) * 100,
        haut: ((y + 15) / HAUTEUR_SCENE) * 100,
      };
    });
  });
  protected readonly largeur = LARGEUR_SCENE;
  protected readonly hauteur = HAUTEUR_SCENE;

  constructor() {
    animer(this.toile, (ctx, maintenant) => {
      const { suite, manquant } = this.serie.question();
      const manquante = this.serie.trouvee() ? -1 : suite.indexOf(manquant);
      this.scene.peindre(ctx, suite.length, manquante, maintenant);
    });
  }
}
