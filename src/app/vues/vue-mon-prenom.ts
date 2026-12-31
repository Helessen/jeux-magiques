import { Component } from '@angular/core';
import { Etiquette, QuestionMonPrenom } from '../exercices/mon-prenom';
import { injecterPartie } from '../services/partie-en-cours';
import { CartesReponse } from './cartes-reponse';

/** Des étiquettes blanches, toutes pareilles : seul le prénom aide à choisir. */
@Component({
  selector: 'app-vue-mon-prenom',
  imports: [CartesReponse],
  styleUrls: ['./vue-cartes.css', './vue-mon-prenom.css'],
  host: {
    class: 'a-l-echelle',
    '[style.--lignes]': 'question.cartes.length / 2',
    '[style.--modele]': 'question.avecModele ? 150 : 0',
    '[style.--lettres]': 'lettres',
  },
  template: `
    @if (question.avecModele) {
      <div class="modele">{{ question.bonne.texte }}</div>
    }
    <app-cartes-reponse
      [choix]="question.cartes"
      [bonne]="question.bonne"
      [images]="true"
      [dessin]="dessin"
    />
    <ng-template #dessin let-carte>
      <span class="etiquette">{{ carte.texte }}</span>
    </ng-template>
  `,
})
export class VueMonPrenom {
  protected readonly question = injecterPartie<QuestionMonPrenom, Etiquette>().question();
  /** Le prénom le plus long décide de la taille : une écriture plus petite serait un indice. */
  protected readonly lettres = Math.max(5, ...this.question.cartes.map((c) => c.texte.length));
}
