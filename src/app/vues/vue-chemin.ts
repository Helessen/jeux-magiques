import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { QuestionChemin } from '../exercices/chemin';
import { injecterPartie } from '../services/partie-en-cours';
import { CartesReponse } from './cartes-reponse';

const DUREE_SAUT = 350;

@Component({
  selector: 'app-vue-chemin',
  imports: [CartesReponse],
  host: { class: 'a-l-echelle' },
  styleUrl: './vue-chemin.css',
  template: `
    <div class="chemin">
      @for (nombre of question.suite; track nombre) {
        @let cache = nombre === question.manquant && !partie.trouvee();
        <div
          class="nenuphar"
          [class.trou]="cache"
          [class.eclaire]="nombre === partie.etape()?.cible"
        >
          {{ cache ? '?' : nombre }}
          @if ($index === grenouille()) {
            <span class="grenouille">🐸</span>
          }
        </div>
      }
    </div>
    <app-cartes-reponse [choix]="question.choix" [bonne]="question.manquant" />
  `,
})
export class VueChemin {
  protected readonly partie = injecterPartie<QuestionChemin, number>();
  protected readonly question = this.partie.question();
  /** Position de la grenouille sur le chemin. */
  protected readonly grenouille = signal(0);

  constructor() {
    let minuterie: ReturnType<typeof setInterval> | undefined;
    // Une fois le nombre trouvé, la grenouille saute de nénuphar en nénuphar
    effect(() => {
      if (!this.partie.trouvee()) return;
      minuterie = setInterval(() => {
        if (this.grenouille() < this.question.suite.length - 1) {
          this.grenouille.update((position) => position + 1);
        } else {
          clearInterval(minuterie);
        }
      }, DUREE_SAUT);
    });
    inject(DestroyRef).onDestroy(() => clearInterval(minuterie));
  }
}
