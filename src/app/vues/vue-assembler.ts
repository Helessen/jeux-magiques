import { Component, inject, signal } from '@angular/core';
import { QuestionAssembler } from '../exercices/lire-syllabes';
import { Bip } from '../services/bip';
import { injecterPartie } from '../services/partie-en-cours';

const VOYELLE = /^[aeiouyé]/;

/** Deux cases à remplir dans l'ordre. Une fois la syllabe trouvée, elles se rejoignent. */
@Component({
  selector: 'app-vue-assembler',
  host: { class: 'a-l-echelle' },
  styleUrl: './vue-assembler.css',
  template: `
    <div class="cases" [class.bon]="partie.trouvee()" [class.soudees]="partie.trouvee()">
      @for (morceau of morceaux; track $index) {
        <span class="case" [class.voyelle]="$index === 1" [class.remplie]="$index < places()">{{
          $index < places() ? morceau : ''
        }}</span>
      }
    </div>
    <div class="rangee-choix">
      @for (tuile of question.tuiles; track tuile) {
        <button
          class="carte"
          [class.voyelle]="estVoyelle(tuile)"
          [class.utilisee]="estPlacee(tuile)"
          [class.eclaire]="partie.etape() && tuile === morceaux[places()]"
          [class.secouee]="secouee() === tuile"
          [disabled]="estPlacee(tuile)"
          (animationend)="secouee.set(null)"
          (click)="choisir(tuile)"
        >
          {{ tuile }}
        </button>
      }
    </div>
  `,
})
export class VueAssembler {
  private readonly bip = inject(Bip);
  protected readonly partie = injecterPartie<QuestionAssembler, string>();
  protected readonly question = this.partie.question();
  protected readonly morceaux = [this.question.syllabe.consonne, this.question.syllabe.voyelle];

  /** Le nombre de morceaux déjà placés. */
  protected readonly places = signal(0);
  protected readonly secouee = signal<string | null>(null);

  protected estVoyelle(tuile: string): boolean {
    return VOYELLE.test(tuile);
  }

  protected estPlacee(tuile: string): boolean {
    return this.morceaux.slice(0, this.places()).includes(tuile);
  }

  protected choisir(tuile: string): void {
    if (this.partie.trouvee()) return;
    if (tuile !== this.morceaux[this.places()]) {
      // La tuile reste disponible : c'est peut-être la bonne lettre, mais pour l'autre case
      this.secouee.set(tuile);
      this.partie.repondre(tuile);
      return;
    }
    this.places.update((n) => n + 1);
    this.bip.jouer(500 + this.places() * 100);
    if (this.places() === this.morceaux.length) {
      this.partie.repondre(this.question.syllabe.texte);
    }
  }
}
