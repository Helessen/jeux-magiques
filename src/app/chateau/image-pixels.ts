import { Component, effect, ElementRef, input, viewChild } from '@angular/core';
import { Dessin, peindre } from './pixels';

/** Affiche un dessin en gros pixels bien nets. L'écran choisit sa taille. */
@Component({
  selector: 'app-image-pixels',
  template: `<canvas #toile></canvas>`,
  styles: `
    :host,
    canvas {
      display: block;
      height: 100%;
    }

    canvas {
      image-rendering: pixelated;
    }
  `,
})
export class ImagePixels {
  readonly dessin = input.required<Dessin>();
  private readonly toile = viewChild.required<ElementRef<HTMLCanvasElement>>('toile');

  constructor() {
    effect(() => {
      const [toile, dessin] = [this.toile().nativeElement, this.dessin()];
      // Donner sa taille à un canvas l'efface : toujours avant de peindre
      toile.width = dessin.largeur;
      toile.height = dessin.hauteur;
      const ctx = toile.getContext('2d');
      if (ctx) peindre(ctx, dessin);
    });
  }
}
