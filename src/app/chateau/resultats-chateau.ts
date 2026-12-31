import { Component, input } from '@angular/core';
import { BilanChateau } from './bilan';

/** Le jeu du château vu par l'adulte : épreuve par épreuve, ce qui est acquis ou à revoir. */
@Component({
  selector: 'app-resultats-chateau',
  template: `
    <h3>🏰 Le jeu du château</h3>
    <p>{{ bilan().resume }}</p>
    @if (bilan().lignes.length > 0) {
      <ul>
        @for (ligne of bilan().lignes; track ligne.id) {
          <li>
            <span class="titre">{{ ligne.emoji }} {{ ligne.titre }}</span>
            <span class="score">{{ ligne.reussies }} sur {{ ligne.questions }}</span>
            @if (ligne.aRevoir.length > 0) {
              <span class="note">Pas du premier coup : {{ ligne.aRevoir.join(', ') }}</span>
            }
          </li>
        }
      </ul>
    }
    <p class="note">
      Les scores comptent les réponses justes du premier coup, dans la dernière histoire jouée. Le
      jeu vérifie les bases de grande section et ne compte pas dans les autres résultats.
    </p>
  `,
  styleUrl: '../ecrans/parent/onglet.css',
  styles: `
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 0 24px;
      padding: 0;
      margin: 8px 0;
      list-style: none;
    }

    li {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 2px 12px;
      align-content: start;
      padding: 8px 0;
      border-top: 1px solid #e7eaf3;
    }

    li .note {
      grid-column: 1 / -1;
    }

    .titre {
      font-weight: 700;
    }
  `,
})
export class ResultatsChateau {
  readonly bilan = input.required<BilanChateau>();
}
