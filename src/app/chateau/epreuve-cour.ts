import { Component, computed, ElementRef, inject, viewChild } from '@angular/core';
import { Perle, QuestionCollier } from '../exercices/collier';
import { PartieEnCours } from '../services/partie-en-cours';
import { CartesReponse } from '../vues/cartes-reponse';
import { animer, attendre, estCalme } from './animation';
import { DALLES } from './dalles';
import { HAUTEUR_SCENE, LARGEUR_SCENE } from './decor';
import {
  AU_CACHOT_PAR_L_EAU,
  CONSIGNE_DALLE,
  COUR_TRAVERSEE,
  ET_MAINTENANT,
  MAUVAISE_DALLE,
} from './paroles-chateau';
import { PartieChateau } from './partie-chateau';
import { DUREE_CHUTE, DUREE_EMPORTE, SceneCour } from './scene-cour';
import { Serie } from './serie';

/** Jeu 4 : les dalles suivent un motif, comme les perles du collier. La mauvaise tombe à l'eau. */
@Component({
  selector: 'app-epreuve-cour',
  imports: [CartesReponse],
  providers: [{ provide: PartieEnCours, useFactory: () => inject(EpreuveCour).serie }],
  template: `
    <button class="consigne" (click)="serie.repeter()">
      🔊 {{ serie.gagnee() ? 'Tu as traversé la cour !' : 'Quelle dalle vient après ?' }}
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
              [bonne]="serie.question().suivante"
              [dessin]="dalle"
              [nom]="nom"
              [images]="true"
            />
          }
          <ng-template #dalle let-perle>
            <span class="dalle" [style.background]="perle.couleur"></span>
          </ng-template>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./epreuve.css', './reponses.css'],
  styles: `
    .dalle {
      width: 78%;
      height: 62%;
      border: calc(4 * var(--u)) solid #2b1d2e;
      border-radius: calc(8 * var(--u));
      box-shadow: inset 0 calc(-12 * var(--u)) 0 rgb(0 0 0 / 25%);
    }
  `,
})
export class EpreuveCour {
  protected readonly partie = inject(PartieChateau);
  private readonly toile = viewChild.required<ElementRef<HTMLCanvasElement>>('toile');
  private readonly scene = new SceneCour(this.partie.personnage(), estCalme());
  readonly serie = new Serie<QuestionCollier, Perle>(DALLES, {
    id: 'cour',
    consigne: () => ({ ecrite: '', parlee: [CONSIGNE_DALLE] }),
    consigneCourte: () => [ET_MAINTENANT],
    paroles: () => [MAUVAISE_DALLE],
    fin: COUR_TRAVERSEE,
    reussir: ({ perles }) => attendre(this.scene.traverser(perles.length + 1, performance.now())),
    // L'enfant court jusqu'à sa dalle, tombe à l'eau, puis revient au départ dans un nuage
    avantErreur: ({ couleur }, { perles }, emporte) =>
      attendre(this.scene.tomber(perles.length + 1, couleur, performance.now(), emporte)),
    rater: () => attendre(DUREE_CHUTE),
    detour: {
      vers: 'cachot',
      erreurs: 2,
      paroles: () => [AU_CACHOT_PAR_L_EAU],
      partir: () => attendre(DUREE_EMPORTE),
    },
    nouvelle: () => this.scene.recommencer(),
  });
  private readonly dalles = computed(() => {
    const { perles, suivante } = this.serie.question();
    // L'aide récite les couleurs : seules les dalles déjà dites restent vives
    const cible = this.serie.etape()?.cible;
    return [...perles, this.serie.trouvee() ? suivante : null].map((perle, i) => {
      if (!perle) return null;
      return typeof cible === 'number' && cible < perles.length && i > cible
        ? '#9aa3b2'
        : perle.couleur;
    });
  });
  protected readonly nom = ({ nom }: Perle): string => `Dalle ${nom}`;
  protected readonly largeur = LARGEUR_SCENE;
  protected readonly hauteur = HAUTEUR_SCENE;

  constructor() {
    animer(this.toile, (ctx, maintenant) => this.scene.peindre(ctx, this.dalles(), maintenant));
  }
}
