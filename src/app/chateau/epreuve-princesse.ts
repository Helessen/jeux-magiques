import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { BOITE_10, QuestionBoite } from '../exercices/boite10';
import { PartieEnCours } from '../services/partie-en-cours';
import { VueCompleter } from '../vues/vue-completer';
import { animer, attendre, estCalme } from './animation';
import { HAUTEUR_SCENE, LARGEUR_SCENE } from './decor';
import { CONSIGNE_CAGE, DES_GARDES, PRINCESSE_LIBRE } from './paroles-chateau';
import { PartieChateau } from './partie-chateau';
import { CADENAS, ScenePrincesse } from './scene-princesse';
import { Serie } from './serie';

/** Jeu 7 de Helessen, gardé pour la fin : compléter à 10 ouvre un cadenas de la cage. */
@Component({
  selector: 'app-epreuve-princesse',
  imports: [VueCompleter],
  providers: [{ provide: PartieEnCours, useFactory: () => inject(EpreuvePrincesse).serie }],
  template: `
    <button class="consigne" (click)="serie.repeter()">
      🔊
      {{
        serie.gagnee()
          ? 'La princesse est libre !'
          : (serie.aideEcrite() ?? serie.consigne().ecrite)
      }}
    </button>
    <div class="scene">
      <div class="cote-a-cote">
        <div class="moitie">
          <div class="a-l-echelle dimensions">
            <div class="tableau">
              <canvas #toile aria-hidden="true" [width]="largeur" [height]="hauteur"></canvas>
            </div>
          </div>
        </div>
        @if (!serie.gagnee()) {
          <div class="moitie">
            @for (question of [serie.question()]; track question) {
              <app-vue-completer />
            }
          </div>
        }
      </div>
    </div>
  `,
  styleUrls: ['./epreuve.css', './deux-parties.css'],
})
export class EpreuvePrincesse {
  protected readonly partie = inject(PartieChateau);
  private readonly toile = viewChild.required<ElementRef<HTMLCanvasElement>>('toile');
  private readonly scene = new ScenePrincesse(this.partie.personnage(), estCalme());
  readonly serie = new Serie<QuestionBoite, number>(BOITE_10, {
    id: 'princesse',
    nombre: CADENAS,
    // Facile : la boîte bien rangée. Ensuite, la collection en désordre à compléter.
    mode: this.partie.difficulte() === 0 ? 0 : 1,
    consigne: (question) => {
      const { ecrite, parlee } = BOITE_10.consigne(question);
      return { ecrite, parlee: this.dejaDit ? parlee : [CONSIGNE_CAGE, ...parlee] };
    },
    fin: PRINCESSE_LIBRE,
    detour: { vers: 'gardes', erreurs: 2, paroles: () => [DES_GARDES] },
    reussir: async () => {
      this.dejaDit = true;
      await attendre(700);
      if (this.serie.rang() < CADENAS - 1) return;
      this.scene.liberer(performance.now());
      await attendre(1200);
    },
  });
  /** L'histoire de la cage n'est racontée qu'une fois. */
  private dejaDit = false;
  protected readonly largeur = LARGEUR_SCENE;
  protected readonly hauteur = HAUTEUR_SCENE;

  constructor() {
    animer(this.toile, (ctx, maintenant) => {
      const ouverts = this.serie.rang() + (this.serie.trouvee() && !this.serie.gagnee() ? 1 : 0);
      this.scene.peindre(ctx, ouverts, maintenant);
    });
  }
}
