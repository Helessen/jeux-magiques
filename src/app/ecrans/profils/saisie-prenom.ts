import { Component, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { CLASSES, Classe } from '../../moteur/classe';
import { Profils } from '../../services/profils';
import { Groupe } from '../../suivi/groupe';
import {
  lireNom,
  lirePrenom,
  LONGUEUR_NOM,
  LONGUEUR_PRENOM,
  nomComplet,
  Profil,
} from '../../suivi/profil';

/** Ajoute un enfant. Le champ se vide ensuite, prêt pour le suivant. */
@Component({
  selector: 'app-saisie-prenom',
  template: `
    <form [class.colonnes]="avecNom()" (submit)="valider($event)">
      <input
        #champ
        type="text"
        autocomplete="off"
        placeholder="Prénom"
        aria-label="Prénom de l'enfant"
        [maxLength]="longueurPrenom"
      />
      @if (avecNom()) {
        <input
          #champNom
          type="text"
          autocomplete="off"
          placeholder="Nom (facultatif)"
          aria-label="Nom de famille, facultatif"
          [maxLength]="longueurNom"
        />
      }
      <select #choix aria-label="Classe" (change)="changerClasse(choix.value)">
        <option value="">Classe (facultatif)</option>
        @for (classe of classes; track classe.id) {
          <option [value]="classe.id">{{ classe.nom }}</option>
        }
      </select>
      <button class="bouton-action valider">{{ bouton() }}</button>
    </form>
    <p role="status">{{ message() }}</p>
  `,
  styles: `
    form {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 12px;
    }

    input,
    select {
      max-width: 100%;
      padding: 8px 14px;
      font: inherit;
      font-size: max(16px, 22 * var(--u));
      border: 3px solid #1c7ed6;
      border-radius: 14px;
    }

    input {
      width: 12em;
    }

    select {
      color: inherit;
      background: white;
    }

    /* Les mêmes colonnes que la liste des enfants, juste en dessous */
    .colonnes {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 245px), 1fr));

      input,
      select {
        width: 100%;
        height: 48px;
        padding-block: 0;
        font-size: 18px;
      }

      button {
        height: 48px;
        padding-block: 0;
        font-size: 18px;
      }
    }

    p {
      min-height: 1.5em;
      margin: 4px 0 0;
      text-align: center;
    }
  `,
})
export class SaisiePrenom {
  private readonly profils = inject(Profils);
  private readonly champ = viewChild.required<ElementRef<HTMLInputElement>>('champ');
  private readonly champNom = viewChild<ElementRef<HTMLInputElement>>('champNom');

  readonly bouton = input('Ajouter');
  /** Propose aussi le nom de famille. */
  readonly avecNom = input(false);
  /** Le groupe où ranger l'enfant, s'il y en a. */
  readonly groupe = input<Groupe>();
  readonly ajoute = output<Profil>();

  protected readonly classes = CLASSES;
  /** Gardée d'un enfant au suivant : une classe entière se saisit plus vite. */
  private readonly classe = signal<Classe | undefined>(undefined);
  protected readonly longueurPrenom = LONGUEUR_PRENOM;
  protected readonly longueurNom = LONGUEUR_NOM;
  protected readonly message = signal('');

  protected changerClasse(id: string): void {
    this.classe.set(CLASSES.find((c) => c.id === id)?.id);
  }

  protected async valider(evenement: Event): Promise<void> {
    evenement.preventDefault();
    const champ = this.champ().nativeElement;
    const prenom = lirePrenom(champ.value);
    if (!prenom) {
      this.message.set('Écris un prénom, avec seulement des lettres.');
      return;
    }
    const champNom = this.champNom()?.nativeElement;
    const nom = lireNom(champNom?.value ?? '');
    if (nom === null) {
      this.message.set('Écris le nom avec seulement des lettres, ou laisse la case vide.');
      return;
    }
    // Vidé tout de suite : deux appuis rapides n'ajoutent pas deux fois le même enfant
    champ.value = '';
    if (champNom) champNom.value = '';
    champ.focus();
    try {
      const profil = await this.profils.ajouter(
        { prenom, nom, classe: this.classe() },
        this.groupe(),
      );
      this.message.set(`${profil.emoji} ${nomComplet(profil)} peut jouer.`);
      this.ajoute.emit(profil);
    } catch (erreur) {
      console.error(erreur);
      this.message.set("L'enfant n'a pas pu être enregistré sur cet appareil.");
    }
  }
}
