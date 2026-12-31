import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { QuestionTracer, ReponseTracer, TRACER } from '../exercices/tracer';
import { PartieEnCours } from '../services/partie-en-cours';
import { VueTracer } from '../vues/vue-tracer';
import { animer, attendre, estCalme } from './animation';
import { HAUTEUR_SCENE, LARGEUR_SCENE } from './decor';
import { PORTE_OUVERTE } from './paroles-chateau';
import { PartieChateau } from './partie-chateau';
import { DUREE_OUVERTURE, HAUT_SERRURE, ScenePorte, SERRURES } from './scene-porte';
import { Serie } from './serie';

/** Jeu 5 : chaque lettre dessinée déverrouille une serrure de la porte du donjon. */
@Component({
  selector: 'app-epreuve-porte',
  imports: [VueTracer],
  providers: [{ provide: PartieEnCours, useFactory: () => inject(EpreuvePorte).serie }],
  template: `
    <button class="consigne" (click)="serie.repeter()">
      🔊
      {{
        serie.gagnee()
          ? 'La porte est ouverte !'
          : (serie.aideEcrite() ?? 'Dessine la lettre ' + serie.question().lettre)
      }}
    </button>
    <div class="scene">
      <div class="cote-a-cote">
        <div class="moitie">
          <div class="a-l-echelle dimensions">
            <div class="tableau">
              <canvas #toile aria-hidden="true" [width]="largeur" [height]="hauteur"></canvas>
              @if (!serie.gagnee() && !ouverte()) {
                @for (lettre of lettres(); track $index) {
                  <span
                    class="etiquette serrure"
                    [style.left.%]="(serrures[$index] / largeur) * 100"
                    [style.top.%]="hautSerrure"
                    >{{ lettre }}</span
                  >
                }
              }
            </div>
          </div>
        </div>
        @if (!serie.gagnee()) {
          <div class="moitie">
            @for (question of [serie.question()]; track question) {
              <app-vue-tracer />
            }
          </div>
        }
      </div>
    </div>
  `,
  styleUrls: ['./epreuve.css', './deux-parties.css'],
  styles: `
    .serrure {
      font-size: calc(58 * var(--u));
    }
  `,
})
export class EpreuvePorte {
  protected readonly partie = inject(PartieChateau);
  private readonly toile = viewChild.required<ElementRef<HTMLCanvasElement>>('toile');
  private readonly scene = new ScenePorte(this.partie.personnage(), estCalme());
  protected readonly lettres = signal<readonly string[]>([]);
  protected readonly ouverte = signal(false);
  readonly serie = new Serie<QuestionTracer, ReponseTracer>(TRACER, {
    id: 'porte',
    fin: PORTE_OUVERTE,
    reussir: async ({ lettre }) => {
      this.lettres.update((lettres) => [...lettres, lettre]);
      await attendre(500);
      if (this.lettres().length < SERRURES.length) return;
      this.ouverte.set(true);
      this.scene.ouvrir(performance.now());
      await attendre(DUREE_OUVERTURE);
    },
  });
  protected readonly serrures = SERRURES;
  protected readonly hautSerrure = ((HAUT_SERRURE + 13) / HAUTEUR_SCENE) * 100;
  protected readonly largeur = LARGEUR_SCENE;
  protected readonly hauteur = HAUTEUR_SCENE;

  constructor() {
    animer(this.toile, (ctx, maintenant) =>
      this.scene.peindre(ctx, this.lettres().length, maintenant),
    );
  }
}
