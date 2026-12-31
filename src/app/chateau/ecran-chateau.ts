import { NgComponentOutlet } from '@angular/common';
import { Component, computed, inject, OnDestroy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Voix } from '../services/voix';
import { Cachot } from './cachot';
import { CarteChateau } from './carte-chateau';
import { ChoixDifficulte } from './choix-difficulte';
import { CreationPersonnage } from './creation-personnage';
import { EPREUVES } from './epreuves';
import { FeteChateau } from './fete-chateau';
import { Gardes } from './epreuve-gardes';
import { ETAPES } from './histoire';
import { PartieChateau } from './partie-chateau';

/** Le jeu du château : la difficulté, le personnage, puis les épreuves l'une après l'autre. */
@Component({
  selector: 'app-chateau',
  host: { '(pointerdown)': 'passer($event)' },
  imports: [
    Cachot,
    CarteChateau,
    ChoixDifficulte,
    CreationPersonnage,
    FeteChateau,
    Gardes,
    NgComponentOutlet,
    RouterLink,
  ],
  template: `
    @switch (partie.ecran()) {
      @case ('difficulte') {
        <app-choix-difficulte />
        <a class="bouton-retour" routerLink="/">← Tous les jeux</a>
      }
      @case ('personnage') {
        <app-creation-personnage />
        <button class="bouton-retour" (click)="partie.ecran.set('difficulte')">← Difficulté</button>
      }
      @case ('carte') {
        <app-carte-chateau />
      }
      @case ('fete') {
        <app-fete-chateau />
      }
      @default {
        <!-- Pendant un détour, l'épreuve attend sans rien perdre -->
        <div class="epreuve" [class.absente]="partie.detour()">
          <ng-container [ngComponentOutlet]="epreuve()" />
        </div>
        @switch (partie.detour()) {
          @case ('cachot') {
            <app-cachot />
          }
          @case ('gardes') {
            <app-gardes />
          }
        }
        <button class="bouton-retour" (click)="partie.ecran.set('difficulte')">← Arrêter</button>
      }
    }
  `,
  styles: `
    :host {
      display: flex;
      flex: 1;
      flex-direction: column;
      align-items: center;
      gap: calc(10 * var(--u));
      width: 100%;
      min-height: 0;
    }

    .epreuve {
      display: contents;
    }

    .epreuve.absente {
      display: none;
    }
  `,
})
export class EcranChateau implements OnDestroy {
  protected readonly partie = inject(PartieChateau);
  private readonly voix = inject(Voix);
  protected readonly epreuve = computed(() => EPREUVES[ETAPES[this.partie.atteinte()].id]);

  constructor() {
    void this.partie.charger();
  }

  /** Toucher la scène, hors d'un bouton, passe la phrase en cours. */
  protected passer({ target }: Event): void {
    if (!(target as Element).closest('button, a')) this.voix.arreter();
  }

  ngOnDestroy(): void {
    this.voix.arreter();
  }
}
