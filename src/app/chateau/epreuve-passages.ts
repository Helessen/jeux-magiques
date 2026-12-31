import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { paroleMot, paroleNom } from '../donnees/mots';
import { CarteMot } from '../exercices/cartes-mots';
import { QuestionSons, SON_DEBUT } from '../exercices/son-debut';
import { NON_CA_CEST } from '../moteur/paroles';
import { animer, attendre, estCalme } from './animation';
import { HAUTEUR_SCENE, LARGEUR_SCENE } from './decor';
import { CONSIGNE_TABLEAU, DES_GARDES, PASSAGE_TROUVE } from './paroles-chateau';
import { PartieChateau } from './partie-chateau';
import {
  centreTableau,
  DUREE_PASSAGE,
  DUREE_SURPRISE,
  ScenePassages,
  TABLEAU,
} from './scene-passages';
import { Serie } from './serie';

/** Jeu 8 de Helessen : le tableau dont le mot commence par le bon son cache un passage secret. */
@Component({
  selector: 'app-epreuve-passages',
  template: `
    <button class="consigne" (click)="serie.repeter()">
      🔊
      {{
        serie.gagnee()
          ? 'Les passages sont trouvés !'
          : (serie.aideEcrite() ?? 'Quel tableau commence par le même son ?')
      }}
    </button>
    <div class="scene">
      <div class="a-l-echelle dimensions">
        <div class="tableau">
          <canvas #toile aria-hidden="true" [width]="largeur" [height]="hauteur"></canvas>
          @for (c of cadres(); track c.carte) {
            <button
              class="cadre"
              [class.eclaire]="serie.etape()?.cible === c.carte"
              [class.faux]="serie.mauvaisesReponses().includes(c.carte)"
              [disabled]="serie.trouvee() || serie.mauvaisesReponses().includes(c.carte)"
              [attr.aria-label]="'Tableau ' + c.carte.mot.mot"
              [style.left.%]="c.gauche"
              [style.top.%]="hautCadre"
              [style.translate]="'-50% ' + (ouvert() === $index ? '-100%' : '0')"
              (click)="serie.repondre(c.carte)"
            >
              {{ c.carte.mot.emoji }}
            </button>
          }
        </div>
        <div class="reponses">
          @if (!serie.gagnee()) {
            <span class="comme">Comme</span>
            <button
              class="modele image"
              [attr.aria-label]="'Écouter le mot ' + serie.question().reference.mot"
              (click)="serie.repeter()"
            >
              {{ serie.question().reference.emoji }}
            </button>
            <span class="comme">🔊</span>
          }
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./epreuve.css', './reponses.css', './epreuve-passages.css'],
})
export class EpreuvePassages {
  protected readonly partie = inject(PartieChateau);
  private readonly toile = viewChild.required<ElementRef<HTMLCanvasElement>>('toile');
  private readonly scene = new ScenePassages(this.partie.personnage(), estCalme());
  protected readonly ouvert = signal<number | null>(null);
  readonly serie = new Serie<QuestionSons, CarteMot>(SON_DEBUT, {
    id: 'passages',
    consigne: ({ reference }) => ({
      ecrite: '',
      parlee: [CONSIGNE_TABLEAU, paroleMot(reference)],
    }),
    fin: PASSAGE_TROUVE,
    consigneCourte: ({ reference }) => [paroleMot(reference)],
    reussir: ({ cartes, bonne }) => {
      const rang = cartes.indexOf(bonne);
      this.ouvert.set(rang);
      this.scene.ouvrir(rang, performance.now());
      return attendre(DUREE_PASSAGE);
    },
    // Derrière un mauvais tableau, des gardes : essayer au hasard ne fait pas gagner de temps
    detour: {
      vers: 'gardes',
      erreurs: 1,
      paroles: (carte) => [NON_CA_CEST, paroleNom(carte.mot), DES_GARDES],
      partir: (carte, { cartes }) => {
        const rang = cartes.indexOf(carte);
        this.ouvert.set(rang);
        this.scene.surprendre(rang, performance.now());
        return attendre(DUREE_SURPRISE);
      },
    },
    nouvelle: () => {
      this.ouvert.set(null);
      this.scene.recommencer();
    },
  });
  protected readonly cadres = computed(() => {
    const { cartes } = this.serie.question();
    return cartes.map((carte, i) => ({
      carte,
      gauche: (centreTableau(i, cartes.length) / LARGEUR_SCENE) * 100,
    }));
  });
  protected readonly hautCadre = (TABLEAU.haut / HAUTEUR_SCENE) * 100;
  protected readonly largeur = LARGEUR_SCENE;
  protected readonly hauteur = HAUTEUR_SCENE;

  constructor() {
    animer(this.toile, (ctx, maintenant) =>
      this.scene.peindre(ctx, this.serie.question().cartes.length, maintenant),
    );
  }
}
