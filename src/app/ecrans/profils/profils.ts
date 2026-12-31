import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Profils } from '../../services/profils';
import { nomAffiche, Profil } from '../../suivi/profil';
import { SaisiePrenom } from './saisie-prenom';

/** « Qui joue ? », ou la création du premier profil quand il n'y en a pas encore. */
@Component({
  selector: 'app-profils',
  imports: [RouterLink, SaisiePrenom],
  styleUrl: './profils.css',
  template: `
    @if (profils.joueurs().length === 0) {
      <h2>Bienvenue !</h2>
      <p>
        Quel est le prénom de l'enfant qui va jouer ? S'il a déjà joué sur cet appareil, il retrouve
        ses résultats.
      </p>
      <app-saisie-prenom
        bouton="Commencer"
        [groupe]="profils.groupeActif()"
        (ajoute)="choisir($event)"
      />
      <p class="note">
        Plusieurs enfants, ou une classe ? Commence par un seul prénom. Les autres s'ajoutent
        ensuite dans l'espace parent, avec le cadenas 🔒 du menu.
      </p>
    } @else {
      <a class="rond-coin" routerLink="/parent" aria-label="Espace parent" title="Espace parent"
        >🔒</a
      >
      <h2>
        Qui joue ?
        @if (profils.groupeActif(); as groupe) {
          <small>{{ groupe.nom }}</small>
        }
      </h2>
      <nav aria-label="Qui joue ?" [class.nombreux]="profils.joueurs().length > 12">
        @for (profil of profils.joueurs(); track profil.id) {
          <button (click)="choisir(profil)">
            <span class="emoji" aria-hidden="true">{{ profil.emoji }}</span>
            {{ nomAffiche(profil, profils.joueurs()) }}
          </button>
        }
      </nav>
    }
  `,
})
export class EcranProfils {
  private readonly routeur = inject(Router);
  protected readonly profils = inject(Profils);
  protected readonly nomAffiche = nomAffiche;

  protected choisir(profil: Profil): void {
    this.profils.choisir(profil.id);
    void this.routeur.navigateByUrl('/');
  }
}
