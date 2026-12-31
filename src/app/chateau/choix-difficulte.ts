import { Component, computed, inject } from '@angular/core';
import { Voix } from '../services/voix';
import { ImagePixels } from './image-pixels';
import { DIFFICULTES_DITES } from './paroles-chateau';
import { Difficulte } from './histoire';
import { PartieChateau } from './partie-chateau';
import { dessinerPersonnage, Pose } from './personnage';

/** Le premier écran : une, deux ou trois épées. */
@Component({
  selector: 'app-choix-difficulte',
  imports: [ImagePixels],
  template: `
    <button class="consigne" (click)="repeter()">🔊 Choisis la difficulté</button>
    <div class="scene">
      <div class="a-l-echelle dimensions">
        <div class="choix">
          @for (n of niveaux(); track n.nom) {
            <button class="niveau" [style.--teinte]="n.couleur" (click)="choisir(n.rang)">
              <app-image-pixels [dessin]="n.dessin" />
              <span class="nom">{{ n.nom }}</span>
              <span class="epees" aria-hidden="true">{{ '⚔️'.repeat(n.rang + 1) }}</span>
            </button>
          }
        </div>
      </div>
    </div>
    @if (partie.atteinte() > 0) {
      <button class="gros-bouton" (click)="partie.jouer()">
        {{ partie.finie() ? '📜 Mon diplôme' : '▶ Continuer mon histoire' }}
      </button>
    }
  `,
  styleUrls: ['./epreuve.css', './choix-difficulte.css'],
})
export class ChoixDifficulte {
  protected readonly partie = inject(PartieChateau);
  private readonly voix = inject(Voix);

  protected readonly niveaux = computed(() =>
    (
      [
        ['Facile', '#2f9e44', 'garde'],
        ['Moyen', '#1c7ed6', 'elan'],
        ['Difficile', '#c92a2a', 'cri'],
      ] as [string, string, Pose][]
    ).map(([nom, couleur, pose], rang) => ({
      nom,
      couleur,
      rang: rang as Difficulte,
      dessin: dessinerPersonnage(this.partie.personnage(), pose),
    })),
  );

  constructor() {
    this.repeter();
  }

  protected repeter(): void {
    void this.voix.dire([DIFFICULTES_DITES]);
  }

  protected choisir(difficulte: Difficulte): void {
    this.partie.choisir(difficulte);
  }
}
