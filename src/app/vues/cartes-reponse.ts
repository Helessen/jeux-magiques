import { NgTemplateOutlet } from '@angular/common';
import { Component, input, TemplateRef } from '@angular/core';
import { injecterPartie } from '../services/partie-en-cours';

const COULEURS = ['#ff6b6b', '#ffa94d', '#51cf66', '#4dabf7', '#b197fc', '#f783ac'];

/** Sur un écran en hauteur : jusqu'à trois cartes par ligne, ou deux lignes égales. */
export const colonnes = (nbCartes: number): number =>
  nbCartes > 3 ? Math.ceil(nbCartes / 2) : nbCartes;

/** Une rangée de cartes, dont une seule est la bonne. Partagée par tous les jeux à choix. */
@Component({
  selector: 'app-cartes-reponse',
  imports: [NgTemplateOutlet],
  host: { '[style.--colonnes]': 'colonnes(choix().length)' },
  styleUrl: './cartes-reponse.css',
  template: `
    <div class="rangee-choix">
      @for (carte of choix(); track carte) {
        <button
          class="carte"
          [attr.aria-label]="nom()?.(carte)"
          [class.image]="images()"
          [style.background-color]="images() ? null : couleurs[$index]"
          [class.bon]="partie.trouvee() && carte === bonne()"
          [class.eclaire]="estEclairee(carte)"
          [class.faux]="partie.mauvaisesReponses().includes(carte)"
          [disabled]="partie.mauvaisesReponses().includes(carte)"
          (click)="partie.repondre(carte)"
        >
          @if (dessin(); as dessin) {
            <ng-container
              [ngTemplateOutlet]="dessin"
              [ngTemplateOutletContext]="{ $implicit: carte }"
            />
          } @else {
            {{ affichage()(carte) }}
          }
        </button>
      }
    </div>
  `,
})
export class CartesReponse<R> {
  readonly choix = input.required<readonly R[]>();
  readonly bonne = input.required<R>();
  /** Comment écrire une réponse sur sa carte. */
  readonly affichage = input<(reponse: R) => string>(String);
  readonly images = input(false);
  /** Pour dessiner la réponse au lieu de l'écrire. */
  readonly dessin = input<TemplateRef<{ $implicit: R }> | null>(null);
  /** Ce que dit un lecteur d'écran, si la carte n'a pas de texte. */
  readonly nom = input<(reponse: R) => string>();

  protected readonly partie = injecterPartie<unknown, R>();
  protected readonly couleurs = COULEURS;
  protected readonly colonnes = colonnes;

  /** Quand l'aide compte, sa cible est un nombre : éclairer la carte de ce nombre tromperait. */
  protected estEclairee(carte: R): boolean {
    return typeof carte !== 'number' && this.partie.etape()?.cible === carte;
  }
}
