import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { slug } from '../moteur/texte';
import { Voix } from '../services/voix';
import { animer, estCalme } from './animation';
import { dessinerPrincesse } from './compagnons';
import { HAUTEUR_SCENE, LARGEUR_SCENE } from './decor';
import { ImagePixels } from './image-pixels';
import { FETE } from './paroles-chateau';
import { PartieChateau } from './partie-chateau';
import { dessinerPersonnage } from './personnage';
import { SceneFete } from './scene-fete';

const DATE = new Intl.DateTimeFormat('fr', { day: 'numeric', month: 'long', year: 'numeric' });

/** La fin de l'histoire : la fête au château et le diplôme de l'enfant. */
@Component({
  selector: 'app-fete-chateau',
  imports: [ImagePixels],
  template: `
    <button class="consigne" (click)="repeter()">🔊 Le château est à toi&nbsp;!</button>
    <div class="scene">
      <div class="cote-a-cote">
        <div class="moitie">
          <div class="a-l-echelle dimensions">
            <div class="tableau">
              <canvas #toile aria-hidden="true" [width]="largeur" [height]="hauteur"></canvas>
            </div>
          </div>
        </div>
        <div class="moitie">
          <div class="a-l-echelle diplome-dimensions">
            <article class="diplome">
              <h2>Diplôme du château</h2>
              <app-image-pixels [dessin]="dessin" />
              <p class="prenom">{{ partie.prenom() }}</p>
              <p>a pris le château et libéré la princesse</p>
              <p class="date">le {{ date }}</p>
            </article>
          </div>
        </div>
      </div>
    </div>
    <div class="boutons">
      <button class="gros-bouton" (click)="partie.ecran.set('difficulte')">🔁 Rejouer</button>
      <button class="gros-bouton pdf" [disabled]="occupe()" (click)="imprimer()">
        🖨️ Diplôme en PDF
      </button>
    </div>
    @if (echec()) {
      <p role="alert">Le PDF n'a pas pu être créé.</p>
    }
  `,
  styleUrls: ['./epreuve.css', './deux-parties.css', './fete-chateau.css'],
})
export class FeteChateau {
  protected readonly partie = inject(PartieChateau);
  private readonly voix = inject(Voix);
  private readonly toile = viewChild.required<ElementRef<HTMLCanvasElement>>('toile');
  private readonly scene = new SceneFete(this.partie.personnage(), estCalme());
  protected readonly dessin = dessinerPersonnage(this.partie.personnage(), 'cri');
  protected readonly date = DATE.format(new Date());
  protected readonly occupe = signal(false);
  protected readonly echec = signal(false);
  protected readonly largeur = LARGEUR_SCENE;
  protected readonly hauteur = HAUTEUR_SCENE;

  constructor() {
    this.repeter();
    animer(this.toile, (ctx, maintenant) => this.scene.peindre(ctx, maintenant));
  }

  /** Une feuille à imprimer, avec le personnage de l'enfant. */
  protected async imprimer(): Promise<void> {
    this.occupe.set(true);
    this.echec.set(false);
    try {
      // Chargés seulement ici : jouer n'en a pas besoin
      const [{ jsPDF }, { ecrireDiplome }] = await Promise.all([
        import('jspdf'),
        import('./diplome'),
      ]);
      const pdf = new jsPDF({ orientation: 'landscape' });
      const prenom = this.partie.prenom();
      ecrireDiplome(pdf, {
        prenom,
        date: this.date,
        personnage: this.dessin,
        princesse: dessinerPrincesse(),
      });
      pdf.save(`diplome-${slug(prenom) || 'chateau'}.pdf`);
    } catch (erreur) {
      console.error(erreur);
      this.echec.set(true);
    } finally {
      this.occupe.set(false);
    }
  }

  protected repeter(): void {
    void this.voix.dire([FETE]);
  }
}
