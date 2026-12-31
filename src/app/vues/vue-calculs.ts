import { Component, computed } from '@angular/core';
import { QuestionCalcul } from '../exercices/calculs';
import { intervalle } from '../moteur/hasard';
import { injecterPartie } from '../services/partie-en-cours';
import { CartesReponse } from './cartes-reponse';

/** Le calcul écrit et, au choix, des objets : on réunit deux groupes, ou on en barre une partie. */
@Component({
  selector: 'app-vue-calculs',
  imports: [CartesReponse],
  host: { class: 'a-l-echelle', '[class.objets]': 'avecObjets()' },
  styleUrl: './vue-calculs.css',
  template: `
    @if (avecObjets()) {
      <div class="groupes">
        @for (groupe of groupes; track $index) {
          <div class="groupe" [class.large]="groupe.length > 10">
            @for (objet of groupe; track objet) {
              <span
                class="objet"
                [class.barre]="estBarre(objet)"
                [class.eclaire]="objet <= compte()"
                [class.a-venir]="estCache(objet)"
                >{{ question.objet }}</span
              >
            }
          </div>
        }
      </div>
    }
    <div class="modele calcul">
      {{ question.a }} {{ question.signe }}
      @if (question.type === 'trou') {
        <span class="trou">{{ reponse() }}</span> = {{ question.resultat }}
      } @else {
        {{ question.b }} = <span class="trou">{{ reponse() }}</span>
      }
    </div>
    <app-cartes-reponse [choix]="question.choix" [bonne]="question.cherche" />
  `,
})
export class VueCalculs {
  protected readonly partie = injecterPartie<QuestionCalcul, number>();
  protected readonly question = this.partie.question();
  /** Les objets sont numérotés à la suite : dans 5 + 3, le deuxième groupe va de 6 à 8. */
  protected readonly groupes =
    this.question.signe === '+'
      ? [intervalle(1, this.question.a), intervalle(this.question.a + 1, this.question.resultat)]
      : [intervalle(1, this.question.a)];
  /** Dans les autres modes, les objets n'apparaissent que pour aider. */
  protected readonly avecObjets = computed(
    () => this.question.type === 'objets' || this.partie.indice() !== null,
  );
  /** Le nombre d'objets déjà comptés par l'aide. */
  protected readonly compte = computed(() => Number(this.partie.etape()?.cible ?? 0));

  /** Montrer tout de suite les objets à trouver donnerait la réponse. */
  protected estCache(numero: number): boolean {
    const { type, a } = this.question;
    return type === 'trou' && !this.partie.trouvee() && numero > Math.max(a, this.compte());
  }

  /** Dans une soustraction, les derniers objets sont ceux que l'on enlève. */
  protected estBarre(numero: number): boolean {
    return this.question.signe === '−' && numero > this.question.resultat;
  }

  protected reponse(): string {
    return this.partie.trouvee() ? String(this.question.cherche) : '?';
  }
}
