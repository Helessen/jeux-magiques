import { Component, computed, input } from '@angular/core';
import { Monstre } from '../donnees/monstres';

const PLACES: Record<Monstre['yeux'], number[]> = { 1: [50], 2: [36, 64], 3: [28, 50, 72] };

@Component({
  selector: 'app-dessin-monstre',
  template: `
    <svg viewBox="0 0 100 100" aria-hidden="true">
      @switch (monstre().tete) {
        @case ('antennes') {
          <path class="trait" d="M38 26L28 7M62 26L72 7" />
          <circle cx="28" cy="7" r="5" />
          <circle cx="72" cy="7" r="5" />
        }
        @case ('cornes') {
          <path class="corne" d="M24 34L16 5L44 24ZM76 34L84 5L56 24Z" />
        }
        @case ('cheveux') {
          <path class="trait" d="M50 24V3M40 25L33 6M60 25L67 6M31 29L19 12M69 29L81 12" />
        }
      }
      <path
        class="corps"
        [attr.fill]="monstre().couleur"
        d="M50 20C78 20 88 40 88 62V92L75 84L62 92L50 84L38 92L25 84L12 92V62C12 40 22 20 50 20Z"
      />
      @for (x of yeux(); track x) {
        <circle class="oeil" [attr.cx]="x" cy="43" r="10" />
        <circle [attr.cx]="x" cy="44" r="4.5" />
      }
      @switch (monstre().bouche) {
        @case ('sourire') {
          <path class="trait" d="M32 62Q50 80 68 62" />
        }
        @case ('rond') {
          <circle class="bouche" cx="50" cy="67" r="8" />
        }
        @case ('dents') {
          <path class="dents" d="M30 60H70V74H30ZM40 60V74M50 60V74M60 60V74" />
        }
      }
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }

    .trait {
      fill: none;
      stroke: #343a40;
      stroke-width: 4;
      stroke-linecap: round;
    }

    circle {
      fill: #343a40;
    }

    .corps,
    .corne,
    .oeil,
    .dents {
      stroke: #343a40;
      stroke-width: 2.5;
      stroke-linejoin: round;
    }

    .corne,
    .oeil,
    .dents {
      fill: white;
    }

    .bouche {
      fill: #862e3a;
    }
  `,
})
export class DessinMonstre {
  readonly monstre = input.required<Monstre>();
  protected readonly yeux = computed(() => PLACES[this.monstre().yeux]);
}
