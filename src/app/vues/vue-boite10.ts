import { Component } from '@angular/core';
import { QuestionBoite } from '../exercices/boite10';
import { intervalle } from '../moteur/hasard';
import { injecterPartie } from '../services/partie-en-cours';
import { CartesReponse } from './cartes-reponse';

@Component({
  selector: 'app-vue-boite10',
  imports: [CartesReponse],
  host: { class: 'a-l-echelle' },
  styleUrl: './vue-boite10.css',
  template: `
    <div class="boite">
      @for (cellule of cellules; track cellule) {
        <div
          class="cellule"
          [class.pleine]="cellule <= question.remplies"
          [class.eclaire]="estCompte(cellule)"
          [class.ajout]="cellule > question.remplies && partie.trouvee()"
        ></div>
      }
    </div>
    <app-cartes-reponse [choix]="question.choix!" [bonne]="question.manque" />
  `,
})
export class VueBoite10 {
  protected readonly partie = injecterPartie<QuestionBoite, number>();
  protected readonly question = this.partie.question();
  protected readonly cellules = intervalle(1, this.question.taille);

  /** L'aide compte les cases vides, l'une après l'autre. */
  protected estCompte(cellule: number): boolean {
    const numero = cellule - this.question.remplies;
    return numero > 0 && numero <= Number(this.partie.etape()?.cible ?? 0);
  }
}
