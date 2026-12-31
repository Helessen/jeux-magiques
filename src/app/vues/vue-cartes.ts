import { Component } from '@angular/core';
import { Carte, QuestionCartes } from '../moteur/cartes';
import { injecterPartie } from '../services/partie-en-cours';
import { CartesReponse, colonnes } from './cartes-reponse';

/** Vue commune aux jeux « regarde ou écoute, puis choisis une carte ». */
@Component({
  selector: 'app-vue-cartes',
  imports: [CartesReponse],
  styleUrl: './vue-cartes.css',
  host: {
    class: 'a-l-echelle',
    '[style.--nb]': 'nb',
    '[style.--colonnes]': 'parLigne',
    '[style.--lignes]': 'nb / parLigne > 1 ? 2 : 1',
    '[style.--modele]': 'question.modele ? (question.modele.image ? 180 : 140) : 0',
  },
  template: `
    @if (question.modele; as modele) {
      <div class="modele" [class.image]="modele.image">{{ modele.texte }}</div>
    }
    <app-cartes-reponse
      [choix]="question.cartes"
      [bonne]="question.bonne"
      [affichage]="texte"
      [images]="question.images"
    />
  `,
})
export class VueCartes {
  protected readonly question = injecterPartie<QuestionCartes, Carte>().question();
  protected readonly nb = this.question.cartes.length;
  protected readonly parLigne = colonnes(this.nb);
  protected readonly texte = (carte: Carte) => carte.affichage;
}
