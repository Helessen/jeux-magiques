import { Component } from '@angular/core';
import { QuestionPlus } from '../exercices/plus';
import { intervalle } from '../moteur/hasard';
import { injecterPartie } from '../services/partie-en-cours';

@Component({
  selector: 'app-vue-plus',
  host: { class: 'a-l-echelle' },
  styleUrl: './vue-plus.css',
  template: `
    <div class="collections">
      @for (quantite of question.quantites; track quantite) {
        <button
          class="collection"
          [style.--taille]="taille(quantite)"
          [class.bon]="partie.trouvee() && quantite === question.plusGrande"
          [class.faux]="partie.mauvaisesReponses().includes(quantite)"
          [disabled]="partie.mauvaisesReponses().includes(quantite)"
          (click)="partie.repondre(quantite)"
        >
          @for (objet of objets(quantite); track objet) {
            <span [class.eclaire]="objet <= compte(quantite)">{{ question.objet }}</span>
          }
        </button>
      }
    </div>
  `,
})
export class VuePlus {
  protected readonly partie = injecterPartie<QuestionPlus, number>();
  protected readonly question = this.partie.question();

  protected objets(quantite: number): number[] {
    return intervalle(1, quantite);
  }

  /** Le nombre d'objets de ce groupe déjà comptés par l'aide. */
  protected compte(quantite: number): number {
    const cible = this.partie.etape()?.cible as { groupe: number; compte: number } | undefined;
    return cible?.groupe === quantite ? cible.compte : 0;
  }

  /** Taille des objets, pour un cadre de 260. Avec le piège, le groupe le plus nombreux prend moins de place. */
  protected taille(quantite: number): number {
    if (!this.question.piege) return 38;
    return quantite === this.question.plusGrande ? 26 : 50;
  }
}
