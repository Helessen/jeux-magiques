import { Component } from '@angular/core';
import { Perle, QuestionCollier } from '../exercices/collier';
import { injecterPartie } from '../services/partie-en-cours';

@Component({
  selector: 'app-vue-collier',
  host: { class: 'a-l-echelle' },
  styleUrl: './vue-collier.css',
  template: `
    <div class="collier">
      @for (perle of question.perles; track $index) {
        <span
          class="perle"
          [class.eclaire]="partie.etape()?.cible === $index"
          [style.background-color]="perle.couleur"
        ></span>
      }
      @if (partie.trouvee()) {
        <span class="perle" [style.background-color]="question.suivante.couleur"></span>
      } @else {
        <span
          class="perle mystere"
          [class.eclaire]="partie.etape()?.cible === question.perles.length"
          >?</span
        >
      }
    </div>
    <div class="rangee-choix">
      @for (perle of question.choix; track perle.nom) {
        <button
          class="carte image"
          [attr.aria-label]="perle.nom"
          [class.bon]="partie.trouvee() && perle === question.suivante"
          [class.faux]="partie.mauvaisesReponses().includes(perle)"
          [disabled]="partie.mauvaisesReponses().includes(perle)"
          (click)="partie.repondre(perle)"
        >
          <span class="perle grande" [style.background-color]="perle.couleur"></span>
        </button>
      }
    </div>
  `,
})
export class VueCollier {
  protected readonly partie = injecterPartie<QuestionCollier, Perle>();
  protected readonly question = this.partie.question();
}
