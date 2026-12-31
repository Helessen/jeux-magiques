import { Component, computed, input, model, output, signal } from '@angular/core';
import { versJour } from '../../suivi/dates';
import { lireDateNote, lireTexteNote, LONGUEUR_NOTE, Note } from '../../suivi/note';

/** Ce que l'adulte écrit : une nouvelle note, ou une note à modifier. */
@Component({
  selector: 'app-saisie-note',
  styleUrls: ['./onglet.css', './saisie-note.css'],
  template: `
    <form novalidate (submit)="valider($event, champDate.value)">
      <label>
        Date
        <input #champDate type="date" [max]="aujourdHui" [value]="note()?.date ?? aujourdHui" />
      </label>
      <label class="texte">
        Note
        <textarea
          #champ
          rows="3"
          placeholder="Par exemple : a compté seul jusqu'à 8 avec des jetons."
          [maxLength]="longueur"
          [value]="texte()"
          (input)="texte.set(champ.value)"
        ></textarea>
      </label>
      <div class="actions">
        <button class="bouton-action valider">
          {{ note() ? 'Enregistrer' : 'Ajouter la note' }}
        </button>
        @if (note()) {
          <button type="button" class="pastille" (click)="annule.emit()">Annuler</button>
        }
        @if (reste() <= 100) {
          <span>Encore {{ reste() }} caractères.</span>
        }
        <span role="status">{{ message() }}</span>
      </div>
    </form>
  `,
})
export class SaisieNote {
  /** La note à modifier. Absente pour une nouvelle note. */
  readonly note = input<Note>();
  readonly texte = model('');
  readonly valide = output<Pick<Note, 'date' | 'texte'>>();
  readonly annule = output();

  protected readonly longueur = LONGUEUR_NOTE;
  protected readonly aujourdHui = versJour(new Date());
  protected readonly reste = computed(() => LONGUEUR_NOTE - this.texte().length);
  protected readonly message = signal('');

  protected valider(evenement: Event, dateSaisie: string): void {
    evenement.preventDefault();
    const texte = lireTexteNote(this.texte());
    const date = lireDateNote(dateSaisie, versJour(new Date()));
    if (!texte) this.message.set("Écris d'abord la note.");
    else if (!date) this.message.set("Choisis la date d'aujourd'hui, ou une date passée.");
    else {
      this.message.set('');
      this.valide.emit({ date, texte });
    }
  }
}
