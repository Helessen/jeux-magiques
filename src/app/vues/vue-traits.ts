import { Component, computed } from '@angular/core';
import { AU_SOL, QuestionTraits, Trait } from '../exercices/traits';
import { injecterPartie } from '../services/partie-en-cours';

@Component({
  selector: 'app-vue-traits',
  host: { class: 'a-l-echelle', '[style.--nb]': 'question.cartes.length' },
  styleUrl: './vue-traits.css',
  template: `
    <div class="traits">
      @for (trait of question.cartes; track trait) {
        <button
          class="case"
          [attr.aria-label]="'Trait ' + ($index + 1)"
          [class.bon]="partie.trouvee() && trait === question.bonne"
          [class.faux]="partie.mauvaisesReponses().includes(trait)"
          [disabled]="partie.mauvaisesReponses().includes(trait)"
          (click)="partie.repondre(trait)"
        >
          <span
            class="trait"
            [style.--longueur]="trait.longueur"
            [style.--sol]="auSol() ? 0 : trait.sol"
            [style.--couleur]="trait.couleur"
          ></span>
        </button>
      }
    </div>
  `,
})
export class VueTraits {
  protected readonly partie = injecterPartie<QuestionTraits, Trait>();
  protected readonly question = this.partie.question();
  /** Pendant l'aide, et après la bonne réponse : l'enfant voit que c'était bien le plus grand. */
  protected readonly auSol = computed(
    () => this.partie.trouvee() || this.partie.etape()?.cible === AU_SOL,
  );
}
