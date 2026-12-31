import { Component } from '@angular/core';
import { Figure, QuestionFigures } from '../moteur/figures';
import { injecterPartie } from '../services/partie-en-cours';
import { CartesReponse, colonnes } from './cartes-reponse';
import { Dessin } from './dessin';

/** Vue commune aux jeux où l'on choisit un dessin : les couleurs et les formes. */
@Component({
  selector: 'app-vue-figures',
  imports: [CartesReponse, Dessin],
  styleUrls: ['./vue-cartes.css', './vue-figures.css'],
  host: {
    class: 'a-l-echelle',
    '[style.--nb]': 'nb',
    '[style.--colonnes]': 'parLigne',
    '[style.--lignes]': 'nb / parLigne > 1 ? 2 : 1',
    '[style.--modele]': 'question.modele ? 180 : 0',
  },
  template: `
    @if (emoji) {
      <div class="modele image">{{ emoji }}</div>
    } @else if (figure) {
      <div class="modele image" role="img" [attr.aria-label]="figure.nom">
        <app-dessin [figure]="figure" />
      </div>
    }
    <app-cartes-reponse
      [choix]="question.cartes"
      [bonne]="question.bonne"
      [images]="true"
      [nom]="nom"
      [dessin]="dessin"
    />
    <ng-template #dessin let-carte><app-dessin [figure]="carte" /></ng-template>
  `,
})
export class VueFigures {
  protected readonly question = injecterPartie<QuestionFigures, Figure>().question();
  protected readonly nb = this.question.cartes.length;
  protected readonly parLigne = colonnes(this.nb);
  private readonly modele = this.question.modele;
  protected readonly emoji = typeof this.modele === 'string' ? this.modele : null;
  protected readonly figure = typeof this.modele === 'string' ? null : this.modele;
  protected readonly nom = (carte: Figure) => carte.nom;
}
