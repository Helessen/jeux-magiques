import { Component } from '@angular/core';
import { QuestionMot } from '../exercices/lire-mot';
import { injecterPartie } from '../services/partie-en-cours';
import { VueCartes } from './vue-cartes';

/** Les cartes habituelles, élargies quand elles portent un mot entier. */
@Component({
  selector: 'app-vue-lire-mot',
  imports: [VueCartes],
  styles: `
    :host {
      display: contents;
    }

    .mots {
      --largeur-carte: 300;
      --hauteur-carte: 125;
      --echelle: 0.48;
    }
  `,
  template: `<app-vue-cartes [class.mots]="!question.images" />`,
})
export class VueLireMot {
  protected readonly question = injecterPartie<QuestionMot, unknown>().question();
}
