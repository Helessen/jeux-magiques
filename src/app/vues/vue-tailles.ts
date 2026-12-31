import { Component, computed, inject, signal } from '@angular/core';
import { Animal, QuestionTailles } from '../exercices/tailles';
import { Bip } from '../services/bip';
import { injecterPartie } from '../services/partie-en-cours';

/** Les animaux sont posés sur le même sol. Quand on les range, chacun descend sur sa marche. */
@Component({
  selector: 'app-vue-tailles',
  host: { class: 'a-l-echelle', '[style.--nb]': 'nb', '[style.--rangees]': 'ranger ? 2 : 1' },
  styleUrl: './vue-tailles.css',
  template: `
    <div class="sol">
      @for (animal of question.animaux; track animal) {
        <button
          class="animal"
          [style.--taille]="animal.taille"
          [attr.aria-label]="'Animal ' + ($index + 1)"
          [class.range]="ranges().includes(animal)"
          [class.trouve]="partie.trouvee() && !ranger && animal === question.attendus[0]"
          [class.faux]="!ranger && refuses().includes(animal)"
          [class.secouee]="secoue() === animal"
          [disabled]="ranges().includes(animal) || (!ranger && refuses().includes(animal))"
          (animationend)="secoue.set(null)"
          (click)="toucher(animal)"
        >
          <span [class.eclaire]="partie.etape()?.cible === animal">{{ animal.emoji }}</span>
        </button>
      }
    </div>
    @if (ranger) {
      <div class="places" [class.bon]="partie.trouvee()">
        @for (place of question.animaux; track $index) {
          @let pose = ranges()[$index];
          <div class="place" [class.nomme]="pose && partie.etape()?.cible === pose">
            @if (pose; as animal) {
              <span class="pose" [style.--taille]="animal.taille">{{ animal.emoji }}</span>
            }
          </div>
        }
      </div>
    }
  `,
})
export class VueTailles {
  private readonly bip = inject(Bip);
  protected readonly partie = injecterPartie<QuestionTailles, readonly Animal[]>();
  protected readonly question = this.partie.question();
  protected readonly ranger = this.question.type === 'ranger';
  protected readonly nb = this.question.animaux.length;
  protected readonly ranges = signal<readonly Animal[]>([]);
  protected readonly secoue = signal<Animal | null>(null);
  protected readonly refuses = computed(() =>
    this.partie.mauvaisesReponses().map((touches) => touches.at(-1)!),
  );

  protected toucher(animal: Animal): void {
    if (this.partie.trouvee()) return;
    const essai = [...this.ranges(), animal];
    if (animal !== this.question.attendus[this.ranges().length]) {
      this.secoue.set(animal);
      this.partie.repondre(essai);
      return;
    }
    this.partie.effacerIndice();
    if (this.ranger) {
      this.ranges.set(essai);
      this.bip.jouer(400 + essai.length * 120);
    }
    if (essai.length === this.question.attendus.length) this.partie.repondre(essai);
  }
}
