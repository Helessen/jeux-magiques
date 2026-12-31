import { Component, input } from '@angular/core';
import { Figure } from '../moteur/figures';

/** Dessine une figure dans tout l'espace qu'on lui donne. */
@Component({
  selector: 'app-dessin',
  template: `
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path
        [attr.d]="figure().contour"
        [attr.fill]="figure().couleur"
        [attr.transform]="
          'translate(50 50) rotate(' +
          (figure().angle ?? 0) +
          ') scale(' +
          (figure().taille ?? 1) +
          ') translate(-50 -50)'
        "
      />
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }

    svg {
      overflow: visible;
    }

    /* Un contour gris : le blanc et le jaune restent visibles sur une carte blanche */
    path {
      stroke: rgb(0 0 0 / 25%);
      stroke-width: 2;
      stroke-linejoin: round;
    }
  `,
})
export class Dessin {
  readonly figure = input.required<Figure>();
}
