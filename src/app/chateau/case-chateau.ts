import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

/** L'entrée du jeu du château dans le menu : une grande bannière, à part des autres jeux. */
@Component({
  selector: 'app-case-chateau',
  imports: [RouterLink],
  template: `
    <a
      [class.bloque]="bloque()"
      [routerLink]="bloque() ? null : '/chateau'"
      [attr.role]="bloque() ? 'link' : null"
      [attr.aria-disabled]="bloque() ? true : null"
      [attr.title]="bloque() ? 'Termine d\\'abord les jeux du jour' : null"
      (click)="bloque() && refuse.emit()"
    >
      <span class="image" aria-hidden="true">🏰</span>
      Le château
      <span class="image" aria-hidden="true">⚔️</span>
    </a>
  `,
  styles: `
    /* La place de l'ombre, quand la bannière touche le bas de la page */
    :host {
      padding-bottom: 6px;
    }

    a {
      display: flex;
      gap: calc(14 * var(--u));
      align-items: center;
      padding: calc(5 * var(--u)) calc(30 * var(--u));
      font-size: max(16 * var(--px), 24 * var(--u));
      font-weight: 700;
      line-height: 1.2;
      color: white;
      text-decoration: none;
      background: #6a4c93;
      border: 3px solid #ffd43b;
      border-radius: 999px;
      box-shadow: 0 4px 0 #46306a;
      transition: transform 0.15s;
    }

    a:not(.bloque):hover {
      transform: translateY(-3px);
    }

    .image {
      font-size: calc(30 * var(--u));
      line-height: 1;
    }

    .bloque {
      cursor: default;
      filter: grayscale(1);
      opacity: 0.45;
    }
  `,
})
export class CaseChateau {
  /** Vrai tant que l'enfant n'a pas fini les jeux du jour. */
  readonly bloque = input(false);
  readonly refuse = output();
}
