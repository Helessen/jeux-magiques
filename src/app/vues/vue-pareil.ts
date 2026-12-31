import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { CarteImage, Image, QuestionPareil } from '../exercices/pareil';
import { injecterPartie } from '../services/partie-en-cours';
import { CartesReponse, colonnes } from './cartes-reponse';
import { DessinMonstre } from './dessin-monstre';

@Component({
  selector: 'app-vue-pareil',
  imports: [CartesReponse, DessinMonstre, NgTemplateOutlet],
  styleUrls: ['./vue-cartes.css', './vue-pareil.css'],
  host: {
    class: 'a-l-echelle',
    '[style.--nb]': 'nb',
    '[style.--colonnes]': 'parLigne',
    '[style.--lignes]': 'nb / parLigne > 1 ? 2 : 1',
    '[style.--modele]': 'question.modele ? 190 : 0',
  },
  template: `
    @if (question.modele; as modele) {
      <div class="modele image">
        <ng-container
          [ngTemplateOutlet]="dessin"
          [ngTemplateOutletContext]="{ $implicit: { image: modele } }"
        />
      </div>
    }
    <app-cartes-reponse
      [choix]="question.cartes"
      [bonne]="question.bonne"
      [images]="true"
      [dessin]="dessin"
    />
    <ng-template #dessin let-carte>
      @if (emoji(carte.image); as emoji) {
        <span class="emoji">{{ emoji }}</span>
      } @else {
        <app-dessin-monstre [monstre]="carte.image" />
      }
    </ng-template>
  `,
})
export class VuePareil {
  protected readonly question = injecterPartie<QuestionPareil, CarteImage>().question();
  protected readonly nb = this.question.cartes.length;
  protected readonly parLigne = colonnes(this.nb);
  protected readonly emoji = (image: Image) => (typeof image === 'string' ? image : null);
}
