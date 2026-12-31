import { Component } from '@angular/core';
import { QuestionBoite } from '../exercices/boite10';
import { injecterPartie } from '../services/partie-en-cours';
import { VueBoite10 } from './vue-boite10';
import { VueSac } from './vue-sac';

/** « La boîte à 10 » : une boîte bien rangée, ou un sac de billes à compléter. */
@Component({
  selector: 'app-vue-completer',
  imports: [VueBoite10, VueSac],
  styles: ':host { display: contents; }',
  template: `
    @if (question.sac) {
      <app-vue-sac />
    } @else {
      <app-vue-boite10 />
    }
  `,
})
export class VueCompleter {
  protected readonly question = injecterPartie<QuestionBoite, number>().question();
}
