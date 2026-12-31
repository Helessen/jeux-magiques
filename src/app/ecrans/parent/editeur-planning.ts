import { Component, model } from '@angular/core';
import { JEUX } from '../../catalogue';
import { Exercice } from '../../moteur/exercice';
import { JOURS } from '../../suivi/dates';
import { basculer, Planning } from '../../suivi/planning';

const jeuxDe = (categorie: Exercice['categorie']): Exercice[] =>
  JEUX.map((jeu) => jeu.exercice).filter((exercice) => exercice.categorie === categorie);

/** Une case par jeu et par jour de la semaine. */
@Component({
  selector: 'app-editeur-planning',
  styleUrl: './editeur-planning.css',
  template: `
    @for (tableau of tableaux; track tableau.titre) {
      <table>
        <thead>
          <tr>
            <th scope="col">{{ tableau.titre }}</th>
            @for (jour of jours; track jour) {
              <th scope="col">{{ jour.slice(0, 3) }}</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (jeu of tableau.jeux; track jeu.id) {
            <tr>
              <th scope="row">{{ jeu.titre }}</th>
              @for (jour of jours; track jour) {
                <td>
                  <label>
                    <input
                      type="checkbox"
                      [checked]="planning()[$index].includes(jeu.id)"
                      [attr.aria-label]="jeu.titre + ', ' + jour"
                      (change)="changer($index, jeu.id)"
                    />
                  </label>
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
    }
  `,
})
export class EditeurPlanning {
  readonly planning = model.required<Planning>();
  protected readonly jours = JOURS;
  protected readonly tableaux = [
    { titre: '📖 Langage et lecture', jeux: jeuxDe('lecture') },
    { titre: '🔢 Mathématiques', jeux: jeuxDe('maths') },
  ];

  protected changer(jour: number, jeu: string): void {
    this.planning.update((planning) => basculer(planning, jour, jeu));
  }
}
