import { Component, computed } from '@angular/core';
import { CarteNombre, CibleCompte, QuestionPetitsNombres } from '../exercices/petits-nombres';
import { injecterPartie } from '../services/partie-en-cours';
import { CartesReponse, colonnes } from './cartes-reponse';

@Component({
  selector: 'app-vue-petits-nombres',
  imports: [CartesReponse],
  styleUrls: ['./vue-cartes.css', './vue-petits-nombres.css'],
  host: {
    class: 'a-l-echelle',
    '[style.--nb]': 'nb',
    '[style.--colonnes]': 'parLigne',
    '[style.--lignes]': 'nb / parLigne > 1 ? 2 : 1',
    '[style.--modele]': '0',
  },
  template: `
    <app-cartes-reponse
      [choix]="question.cartes"
      [bonne]="question.bonne"
      [affichage]="chiffre"
      [images]="objets"
      [nom]="chiffre"
      [dessin]="objets ? dessin : null"
    />
    <ng-template #dessin let-carte>
      <span class="objets" aria-hidden="true">
        @for (case of cases; track case) {
          @let rang = rangDe(carte, case);
          <span [class.eclaire]="rang > 0 && rang <= compte(carte)">{{
            rang > 0 ? question.objet : ''
          }}</span>
        }
      </span>
    </ng-template>
  `,
})
export class VuePetitsNombres {
  private readonly partie = injecterPartie<QuestionPetitsNombres, CarteNombre>();
  protected readonly question = this.partie.question();
  protected readonly objets = this.question.type === 'objets';
  protected readonly nb = this.question.cartes.length;
  protected readonly parLigne = colonnes(this.nb);
  protected readonly cases = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  protected readonly chiffre = (carte: CarteNombre) => String(carte.nombre);
  private readonly cible = computed(() => this.partie.etape()?.cible as CibleCompte | undefined);

  /** 1 pour le premier objet de la carte, 0 pour une case vide. On compte de gauche à droite. */
  protected rangDe({ cases }: CarteNombre, position: number): number {
    return cases.includes(position) ? cases.filter((c) => c <= position).length : 0;
  }

  /** Le nombre d'objets de cette carte déjà comptés par l'aide. */
  protected compte(carte: CarteNombre): number {
    return this.cible()?.carte === carte ? this.cible()!.compte : 0;
  }
}
