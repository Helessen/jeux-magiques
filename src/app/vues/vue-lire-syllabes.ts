import { Component } from '@angular/core';
import { QuestionLire } from '../exercices/lire-syllabes';
import { injecterPartie } from '../services/partie-en-cours';
import { VueAssembler } from './vue-assembler';
import { VueCartes } from './vue-cartes';

/** Choisit l'affichage selon le mode : des cartes à choisir, ou des lettres à assembler. */
@Component({
  selector: 'app-vue-lire-syllabes',
  imports: [VueAssembler, VueCartes],
  // Une syllabe a jusqu'à quatre lettres : elle est écrite plus petit qu'une lettre seule
  styles: ':host { display: contents; } app-vue-cartes.texte { --echelle: 0.52; }',
  template: `
    @if (question.type === 'assemble') {
      <app-vue-assembler />
    } @else {
      <app-vue-cartes [class.texte]="question.type === 'ecoute'" />
    }
  `,
})
export class VueLireSyllabes {
  protected readonly question = injecterPartie<QuestionLire, unknown>().question();
}
