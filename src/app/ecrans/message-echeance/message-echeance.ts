import {
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { Echeances } from '../../services/echeances';
import { ecrireDate, depuisJour } from '../../suivi/dates';
import { ecrireDelai, joursRestants } from '../../suivi/groupe';

/** Par-dessus n'importe quel écran : un groupe vient d'être effacé, ou va l'être bientôt. */
@Component({
  selector: 'app-message-echeance',
  styleUrl: './message-echeance.css',
  template: `
    <div role="alertdialog" aria-modal="true" aria-labelledby="titre-echeance">
      @if (echeances.nouveaux().length > 0) {
        <h2 id="titre-echeance">🗑️ Données effacées</h2>
        @for (efface of echeances.nouveaux(); track efface.date + efface.nom) {
          <p>
            La date choisie pour <strong>{{ efface.nom }}</strong> est arrivée. Le groupe a été
            effacé de cet appareil le {{ ecrireDate(efface.date) }}, avec {{ efface.enfants }}
            {{ efface.enfants > 1 ? 'enfants' : 'enfant' }} avec tous leurs résultats et les notes.
          </p>
        }
        <p class="note">
          Message pour les adultes. Si le groupe a été exporté dans un fichier, pense à effacer
          aussi ce fichier quand il ne sert plus.
        </p>
      } @else if (rappel(); as rappel) {
        <h2 id="titre-echeance">⏰ Bientôt effacé</h2>
        <p>
          Le groupe <strong>{{ rappel.nom }}</strong>, ses enfants, leurs notes et leurs résultats
          seront effacés {{ rappel.delai }}, le {{ rappel.date }}.
        </p>
        <p class="note">
          Message pour les adultes. Pour garder ces données, exporte-les ou change la date dans
          l'espace parent, onglet « Enfants ».
        </p>
      }
      <button #bouton class="bouton-action valider" (click)="fermer()">J'ai compris</button>
    </div>
  `,
})
export class MessageEcheance {
  protected readonly echeances = inject(Echeances);
  private readonly bouton = viewChild.required<ElementRef<HTMLButtonElement>>('bouton');

  protected readonly ecrireDate = (ms: number) => ecrireDate(new Date(ms));
  protected readonly rappel = computed(() => {
    const groupe = this.echeances.rappel();
    if (!groupe?.expiration) return null;
    return {
      nom: groupe.nom,
      date: ecrireDate(depuisJour(groupe.expiration)),
      delai: ecrireDelai(joursRestants(groupe.expiration, new Date())),
    };
  });

  constructor() {
    // Le clavier et le lecteur d'écran arrivent sur le message, et non derrière lui
    afterRenderEffect(() => this.bouton().nativeElement.focus());
  }

  protected fermer(): void {
    if (this.echeances.nouveaux().length > 0) this.echeances.marquerVus();
    else this.echeances.rappelLu();
  }
}
