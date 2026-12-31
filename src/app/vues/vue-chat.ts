import { Component } from '@angular/core';
import { CarteChat, QuestionChat } from '../exercices/chat';
import { injecterPartie } from '../services/partie-en-cours';
import { CartesReponse, colonnes } from './cartes-reponse';
import { DessinChat } from './dessin-chat';

/** Des images plus grandes que dans les autres jeux : trois au plus par ligne. */
@Component({
  selector: 'app-vue-chat',
  imports: [CartesReponse, DessinChat],
  styles: `
    :host {
      --largeur-carte: 200;
      --hauteur-carte: 200;
      --largeur: max(440, var(--colonnes) * 220);
      --hauteur: calc(var(--lignes) * 218 + 60);
    }

    app-cartes-reponse {
      display: block;
      max-width: calc(var(--colonnes) * 220 * var(--u));
    }

    app-dessin-chat {
      width: 90%;
      height: 90%;
    }
  `,
  host: {
    class: 'a-l-echelle',
    '[style.--colonnes]': 'parLigne',
    '[style.--lignes]': 'nb / parLigne > 1 ? 2 : 1',
  },
  template: `
    <app-cartes-reponse
      [choix]="question.cartes"
      [bonne]="question.bonne"
      [images]="true"
      [dessin]="dessin"
      [nom]="nom"
    />
    <ng-template #dessin let-carte><app-dessin-chat [position]="carte.position" /></ng-template>
  `,
})
export class VueChat {
  protected readonly question = injecterPartie<QuestionChat, CarteChat>().question();
  protected readonly nb = this.question.cartes.length;
  protected readonly parLigne = colonnes(this.nb);
  protected readonly nom = (carte: CarteChat) => carte.texte;
}
