import { Component, computed, inject, signal } from '@angular/core';
import { QuestionBoite } from '../exercices/boite10';
import { intervalle } from '../moteur/hasard';
import { Bip } from '../services/bip';
import { injecterPartie } from '../services/partie-en-cours';

/** Les colonnes du sac : ses places, bien alignées, sont cachées par le désordre des billes. */
const COLONNES = 5;

/** Toucher une bille de la réserve la met dans le sac ; la toucher dans le sac l'en retire. */
@Component({
  selector: 'app-vue-sac',
  host: { class: 'a-l-echelle' },
  styleUrl: './vue-sac.css',
  template: `
    <div class="jeu">
      <div class="reserve">
        @for (bille of reserve; track bille) {
          @if (places().has(bille)) {
            <span class="vide"></span>
          } @else {
            <button
              class="bille ajoutee"
              aria-label="Mettre une bille dans le sac"
              (click)="ajouter(bille)"
            ></button>
          }
        }
      </div>
      <div class="sac" [class.bon]="partie.trouvee()">
        <span class="etiquette">{{ question.taille }}</span>
        @for (place of dejaLa; track place) {
          <span
            class="bille"
            [style.left.%]="gauche(place)"
            [style.top.%]="haut(place)"
            [class.eclaire]="$index < compte()"
          ></span>
        }
        @for (ajout of places(); track ajout[0]) {
          <button
            class="bille ajoutee"
            aria-label="Retirer cette bille du sac"
            [style.left.%]="gauche(ajout[1])"
            [style.top.%]="haut(ajout[1])"
            [class.eclaire]="question.remplies + $index < compte()"
            (click)="retirer(ajout[0])"
          ></button>
        }
      </div>
    </div>
    <button class="bouton-action valider" (click)="valider()">✔ Voilà !</button>
  `,
})
export class VueSac {
  private readonly bip = inject(Bip);
  protected readonly partie = injecterPartie<QuestionBoite, number>();
  protected readonly question = this.partie.question();
  private readonly sac = this.question.sac!;

  protected readonly reserve = intervalle(1, this.sac.reserve);
  protected readonly dejaLa = this.sac.places.slice(0, this.question.remplies);
  /** Les billes ajoutées par l'enfant, et la place de chacune : elle ne bouge plus ensuite. */
  protected readonly places = signal<ReadonlyMap<number, number>>(new Map());
  /** Le nombre de billes du sac déjà comptées par l'aide. */
  protected readonly compte = computed(() => Number(this.partie.etape()?.cible ?? 0));

  protected ajouter(bille: number): void {
    if (this.partie.trouvee()) return;
    const prises = [...this.dejaLa, ...this.places().values()];
    const libre = this.sac.places.find((place) => !prises.includes(place))!;
    this.places.update((places) => new Map([...places, [bille, libre]]));
    this.bip.jouer(700);
  }

  protected retirer(bille: number): void {
    if (this.partie.trouvee()) return;
    this.places.update((places) => new Map([...places].filter(([autre]) => autre !== bille)));
    this.bip.jouer(350);
  }

  protected valider(): void {
    if (this.places().size > 0) this.partie.repondre(this.places().size);
  }

  /** Chaque place est un peu décalée, toujours de la même façon : les billes ont l'air en vrac. */
  protected gauche(place: number): number {
    return 5 + (place % COLONNES) * 18.4 + ((place * 7) % 5) * 0.9;
  }

  protected haut(place: number): number {
    return 15 + Math.floor(place / COLONNES) * 20.5 + ((place * 3) % 4) * 1.4;
  }
}
