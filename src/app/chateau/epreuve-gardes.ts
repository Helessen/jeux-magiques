import {
  Component,
  computed,
  ElementRef,
  inject,
  OnDestroy,
  signal,
  viewChild,
} from '@angular/core';
import { paroleNombre } from '../moteur/paroles';
import { Bip } from '../services/bip';
import { Voix } from '../services/voix';
import { animer, attendre, estCalme } from './animation';
import { HAUTEUR_SCENE, LARGEUR_SCENE } from './decor';
import {
  assommer,
  cible,
  creerTroupe,
  ERREURS_AVANT_AIDE,
  estBattue,
  queDesChiffres,
} from './gardes';
import { GARDES_BATTUS, GARDES_CHIFFRES, GARDES_DEBOUT, GARDES_NOMBRES } from './paroles-chateau';
import { PartieChateau } from './partie-chateau';
import { DUREE_COUP, DUREE_RATE, PANNEAU, PLACES, SceneGardes } from './scene-gardes';

/** Le détour des gardes : les toucher dans l'ordre des nombres. Une erreur, et ils se relèvent. */
@Component({
  selector: 'app-gardes',
  template: `
    <button class="consigne" (click)="repeter()">🔊 {{ titre() }}</button>
    <div class="scene">
      <div class="a-l-echelle dimensions">
        <div class="tableau">
          <canvas #toile aria-hidden="true" [width]="largeur" [height]="hauteur"></canvas>
          @for (nombre of troupe().nombres; track $index) {
            @if (!troupe().assommes.has($index)) {
              <button
                class="garde"
                [style.left.%]="(places[$index] / largeur) * 100"
                [style.top.%]="haut"
                [attr.aria-label]="'Garde ' + nombre"
                (click)="toucher($index)"
              >
                <span class="etiquette">{{ nombre }}</span>
              </button>
            }
          }
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./epreuve.css', './reponses.css'],
  styles: `
    .dimensions {
      --hauteur: 620;
    }

    /* Le bouton couvre le panneau et le garde : une grande zone à toucher */
    .garde {
      position: absolute;
      width: 20%;
      height: 53%;
      padding: 0;
      background: none;
      border: none;
      transform: translateX(-50%);
    }

    .etiquette {
      top: 14%;
      left: 50%;
      font-size: calc(62 * var(--u));
    }
  `,
})
export class Gardes implements OnDestroy {
  private readonly partie = inject(PartieChateau);
  private readonly voix = inject(Voix);
  private readonly bip = inject(Bip);
  private readonly toile = viewChild.required<ElementRef<HTMLCanvasElement>>('toile');
  private readonly scene = new SceneGardes(this.partie.personnage(), estCalme());
  private readonly occupe = signal(false);
  private fermee = false;

  readonly troupe = signal(creerTroupe(this.partie.difficulte()));
  /** Le bon garde est montré pendant l'explication, puis à chaque fois si l'enfant a du mal. */
  private readonly montre = computed(() => {
    const troupe = this.troupe();
    return this.occupe() || troupe.erreurs >= ERREURS_AVANT_AIDE ? cible(troupe) : -1;
  });
  private readonly consigne = computed(() =>
    queDesChiffres(this.troupe()) ? GARDES_CHIFFRES : GARDES_NOMBRES,
  );
  protected readonly titre = computed(() => {
    if (estBattue(this.troupe())) return 'Les gardes sont assommés !';
    const mot = queDesChiffres(this.troupe()) ? 'chiffre' : 'nombre';
    return `Touche les gardes, du plus petit ${mot} au plus grand`;
  });
  protected readonly places = PLACES;
  protected readonly haut = (PANNEAU.haut / HAUTEUR_SCENE) * 100;
  protected readonly largeur = LARGEUR_SCENE;
  protected readonly hauteur = HAUTEUR_SCENE;

  constructor() {
    this.repeter();
    animer(this.toile, (ctx, maintenant) => this.scene.peindre(ctx, this.montre(), maintenant));
  }

  ngOnDestroy(): void {
    this.fermee = true;
    this.voix.arreter();
  }

  protected repeter(): void {
    if (!this.occupe()) void this.voix.dire([this.consigne()]);
  }

  protected toucher(rang: number): void {
    if (this.occupe() || estBattue(this.troupe())) return;
    void (rang === cible(this.troupe()) ? this.frapper(rang) : this.rater(rang));
  }

  private async frapper(rang: number): Promise<void> {
    this.scene.assommer(rang, performance.now());
    this.bip.jouer(500 + this.troupe().assommes.size * 150);
    this.troupe.update((troupe) => assommer(troupe, rang));
    if (!estBattue(this.troupe())) return;
    await Promise.all([this.voix.dire([GARDES_BATTUS]), attendre(DUREE_COUP + 900)]);
    if (!this.fermee) this.partie.liberer();
  }

  private async rater(rang: number): Promise<void> {
    this.occupe.set(true);
    this.scene.rater(rang, performance.now());
    const { nombres, erreurs } = this.troupe();
    const petit = nombres[cible(this.troupe())];
    await Promise.all([
      this.voix.dire([GARDES_DEBOUT, paroleNombre(petit)]),
      attendre(DUREE_RATE + 400),
    ]);
    if (this.fermee) return;
    // D'autres nombres : essayer chaque garde l'un après l'autre ne mène à rien
    this.troupe.set(creerTroupe(this.partie.difficulte(), erreurs + 1));
    this.scene.relever(performance.now());
    this.occupe.set(false);
  }
}
