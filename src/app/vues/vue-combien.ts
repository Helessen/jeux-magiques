import { Component, computed } from '@angular/core';
import { QuestionCombien } from '../exercices/combien';
import { injecterPartie } from '../services/partie-en-cours';
import { CartesReponse } from './cartes-reponse';

/** Cases à remplir dans une grille de 3 × 3, comme sur un dé. */
const POSITIONS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

@Component({
  selector: 'app-vue-combien',
  imports: [CartesReponse],
  host: { class: 'a-l-echelle' },
  styleUrl: './vue-combien.css',
  template: `
    <div class="plateau">
      @for (de of question.des; track $index; let rang = $index) {
        <div class="de">
          @for (case of cases; track case) {
            @let numero = positions[de].indexOf(case) + 1;
            <span
              [class.point]="numero > 0"
              [class.eclaire]="
                numero > 0 && numero + (rang === 1 ? question.des[0] : 0) <= compte()
              "
            ></span>
          }
        </div>
      }
    </div>

    <app-cartes-reponse [choix]="question.choix" [bonne]="question.total" />
  `,
})
export class VueCombien {
  private readonly partie = injecterPartie<QuestionCombien, number>();
  protected readonly question = this.partie.question();
  /** Le nombre de points déjà comptés par l'aide. */
  protected readonly compte = computed(() => Number(this.partie.etape()?.cible ?? 0));
  protected readonly cases = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  protected readonly positions = POSITIONS;
}
