import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { COMBIEN, QuestionCombien } from '../exercices/combien';
import { PartieEnCours } from '../services/partie-en-cours';
import { CartesReponse } from '../vues/cartes-reponse';
import { animer, attendre, estCalme } from './animation';
import { HAUTEUR_SCENE, LARGEUR_SCENE } from './decor';
import { CONSIGNE_CACHOT, SORTI } from './paroles-chateau';
import { PartieChateau } from './partie-chateau';
import { DUREE_SORTIE, SceneCachot } from './scene-cachot';
import { CACHOT, Serie } from './serie';

/** Une seule question, facile : l'enfant compte les points, prend la bonne clé et repart. */
@Component({
  selector: 'app-cachot',
  imports: [CartesReponse],
  providers: [{ provide: PartieEnCours, useFactory: () => inject(Cachot).serie }],
  template: `
    <button class="consigne" (click)="serie.repeter()">
      🔊
      {{ serie.gagnee() ? 'Tu es libre !' : 'Combien de points ? Trouve la bonne clé' }}
    </button>
    <div class="scene">
      <div class="a-l-echelle dimensions">
        <div class="tableau">
          <canvas #toile aria-hidden="true" [width]="largeur" [height]="hauteur"></canvas>
        </div>
        <div class="reponses">
          @if (!serie.gagnee()) {
            <app-cartes-reponse
              [choix]="serie.question().choix"
              [bonne]="serie.question().total"
              [dessin]="cle"
              [nom]="nom"
            />
          }
          <ng-template #cle let-nombre>
            <span class="cle"><small aria-hidden="true">🗝️</small>{{ nombre }}</span>
          </ng-template>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./epreuve.css', './reponses.css'],
  styles: `
    .cle {
      display: flex;
      gap: 0.1em;
      align-items: center;
    }

    .cle small {
      font-size: 0.65em;
    }
  `,
})
export class Cachot {
  protected readonly partie = inject(PartieChateau);
  private readonly toile = viewChild.required<ElementRef<HTMLCanvasElement>>('toile');
  private readonly scene = new SceneCachot(this.partie.personnage(), estCalme());
  readonly serie = new Serie<QuestionCombien, number>(COMBIEN, {
    id: CACHOT,
    nombre: 1,
    // Un seul dé, même au niveau difficile : il faut pouvoir sortir
    niveau: Math.min(1, this.partie.difficulte()),
    consigne: () => ({ ecrite: '', parlee: [CONSIGNE_CACHOT] }),
    fin: SORTI,
    suite: () => this.partie.liberer(),
    reussir: () => {
      this.scene.ouvrir(performance.now());
      return attendre(DUREE_SORTIE);
    },
  });
  protected readonly nom = (nombre: number): string => `Clé ${nombre}`;
  protected readonly largeur = LARGEUR_SCENE;
  protected readonly hauteur = HAUTEUR_SCENE;

  constructor() {
    animer(this.toile, (ctx, maintenant) =>
      this.scene.peindre(
        ctx,
        this.serie.question().total,
        Number(this.serie.etape()?.cible ?? 0),
        maintenant,
      ),
    );
  }
}
