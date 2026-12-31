import { Component, computed, inject, signal } from '@angular/core';
import { QuestionMarchand } from '../exercices/marchand';
import { intervalle } from '../moteur/hasard';
import { Bip } from '../services/bip';
import { injecterPartie } from '../services/partie-en-cours';

/** Toucher un article de l'étalage le met dans le panier ; le toucher dans le panier l'en retire. */
@Component({
  selector: 'app-vue-marchand',
  host: {
    class: 'a-l-echelle',
    '[style.--colonnes]': 'question.stock',
    '[style.--colonnes-hauteur]': 'moitie',
  },
  styleUrl: './vue-marchand.css',
  template: `
    <div class="modele">{{ question.demande }}</div>
    <div class="etalage">
      @for (article of stock; track article) {
        @if (panier().includes(article)) {
          <span class="vide"></span>
        } @else {
          <button class="article" (click)="ajouter(article)">{{ question.article.emoji }}</button>
        }
      }
    </div>
    <div class="panier" [class.bon]="partie.trouvee()">
      @for (article of panier(); track article) {
        <button class="article" [class.eclaire]="$index < compte()" (click)="retirer(article)">
          {{ question.article.emoji }}
        </button>
      }
    </div>
    <button class="bouton-action valider" (click)="valider()">✔ Voilà !</button>
  `,
})
export class VueMarchand {
  private readonly bip = inject(Bip);
  protected readonly partie = injecterPartie<QuestionMarchand, number>();
  protected readonly question = this.partie.question();

  protected readonly panier = signal<readonly number[]>([]);
  protected readonly stock = intervalle(1, this.question.stock);
  /** Sur un écran en hauteur, les articles se partagent en deux lignes. */
  protected readonly moitie = Math.ceil(this.question.stock / 2);
  /** Le nombre d'articles du panier déjà comptés par l'aide. */
  protected readonly compte = computed(() => Number(this.partie.etape()?.cible ?? 0));

  protected ajouter(article: number): void {
    if (this.partie.trouvee()) return;
    this.panier.update((articles) => [...articles, article]);
    this.bip.jouer(700);
  }

  protected retirer(article: number): void {
    if (this.partie.trouvee()) return;
    this.panier.update((articles) => articles.filter((a) => a !== article));
    this.bip.jouer(350);
  }

  protected valider(): void {
    if (this.panier().length > 0) this.partie.repondre(this.panier().length);
  }
}
