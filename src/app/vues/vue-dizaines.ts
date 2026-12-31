import { Component, computed, inject, signal } from '@angular/core';
import { QuestionDizaines } from '../exercices/dizaines';
import { intervalle } from '../moteur/hasard';
import { Bip } from '../services/bip';
import { injecterPartie } from '../services/partie-en-cours';
import { CartesReponse } from './cartes-reponse';

/** Au-delà de neuf cubes, il faut prendre une barre : c'est le principe de la dizaine. */
const MAX_PAR_SORTE = 9;

/** Des barres de dix et des cubes, à compter ou à poser soi-même. */
@Component({
  selector: 'app-vue-dizaines',
  imports: [CartesReponse],
  host: { class: 'a-l-echelle', '[class.choix]': '!!question.choix' },
  styleUrl: './vue-dizaines.css',
  template: `
    @if (!question.choix) {
      <div class="modele">{{ question.nombre }}</div>
    }
    <div class="materiel" [class.bon]="partie.trouvee()">
      <div class="barres">
        @for (barre of numeros(dizaines()); track barre) {
          <button
            class="barre"
            [class.eclaire]="barre * 10 <= compte()"
            aria-label="Barre de dix"
            [disabled]="!modifiable()"
            (click)="changer(dizaines, -1)"
          >
            @for (cube of dixCubes; track cube) {
              <span></span>
            }
          </button>
        }
      </div>
      <div class="cubes">
        @for (cube of numeros(unites()); track cube) {
          <button
            class="cube"
            [class.eclaire]="question.dizaines * 10 + cube <= compte()"
            aria-label="Cube"
            [disabled]="!modifiable()"
            (click)="changer(unites, -1)"
          ></button>
        }
      </div>
    </div>
    @if (question.choix; as choix) {
      <app-cartes-reponse class="nombres" [choix]="choix" [bonne]="question.nombre" />
    } @else {
      <div class="boutons">
        <button class="bouton-action dix" (click)="changer(dizaines, 1)">+ 10</button>
        <button class="bouton-action un" (click)="changer(unites, 1)">+ 1</button>
        <button class="bouton-action valider" (click)="valider()">✔ Voilà !</button>
      </div>
    }
  `,
})
export class VueDizaines {
  private readonly bip = inject(Bip);
  protected readonly partie = injecterPartie<QuestionDizaines, number>();
  protected readonly question = this.partie.question();
  protected readonly dixCubes = intervalle(1, 10);

  protected readonly dizaines = signal(this.question.choix ? this.question.dizaines : 0);
  protected readonly unites = signal(this.question.choix ? this.question.unites : 0);
  /** Le nombre de cubes déjà comptés par l'aide. */
  protected readonly compte = computed(() => Number(this.partie.etape()?.cible ?? 0));
  protected readonly modifiable = computed(() => !this.question.choix && !this.partie.trouvee());

  protected numeros(quantite: number): number[] {
    return intervalle(1, quantite);
  }

  protected changer(sorte: typeof this.dizaines, pas: 1 | -1): void {
    const quantite = sorte() + pas;
    if (!this.modifiable() || quantite > MAX_PAR_SORTE) return;
    sorte.set(quantite);
    this.bip.jouer(pas > 0 ? 700 : 350);
  }

  protected valider(): void {
    const nombre = this.dizaines() * 10 + this.unites();
    if (nombre > 0) this.partie.repondre(nombre);
  }
}
