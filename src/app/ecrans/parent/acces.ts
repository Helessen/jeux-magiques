import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AccesParent, creerMultiplication } from '../../services/acces-parent';

@Component({
  selector: 'app-acces',
  imports: [RouterLink],
  styleUrl: './acces.css',
  template: `
    <h2>🔒 Espace parent</h2>
    <form (submit)="valider($event, champ)">
      <label for="reponse">Combien font {{ operation().a }} × {{ operation().b }} ?</label>
      <input #champ id="reponse" type="text" inputmode="numeric" autocomplete="off" />
      <button class="bouton-action valider">Entrer</button>
    </form>
    <p role="status">{{ message() }}</p>
    <a class="bouton-retour" routerLink="/">← Tous les jeux</a>
  `,
})
export class EcranAcces {
  private readonly acces = inject(AccesParent);
  private readonly routeur = inject(Router);
  protected readonly operation = signal(creerMultiplication(Math.random));
  protected readonly message = signal('');

  protected valider(evenement: Event, champ: HTMLInputElement): void {
    evenement.preventDefault();
    if (this.acces.ouvrir(this.operation(), Number(champ.value))) {
      void this.routeur.navigateByUrl('/parent', { replaceUrl: true });
      return;
    }
    // Une nouvelle opération à chaque essai, pour qu'on ne trouve pas en tâtonnant
    this.operation.set(creerMultiplication(Math.random));
    this.message.set("Ce n'est pas ça. Voici une autre opération.");
    champ.value = '';
    champ.focus();
  }
}
