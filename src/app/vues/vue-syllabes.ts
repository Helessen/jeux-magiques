import { Component, computed, inject, signal } from '@angular/core';
import { QuestionSyllabes } from '../exercices/syllabes';
import { intervalle } from '../moteur/hasard';
import { Bip } from '../services/bip';
import { injecterPartie } from '../services/partie-en-cours';

const COUPS_MAX = 6;

@Component({
  selector: 'app-vue-syllabes',
  host: { class: 'a-l-echelle' },
  styleUrl: './vue-syllabes.css',
  template: `
    <div class="duo">
      <div class="modele image">{{ question.mot.emoji }}</div>
      <button class="tambour" aria-label="Taper sur le tambour" (click)="taper()">🥁</button>
    </div>
    <div class="coups" [class.bon]="partie.trouvee()">
      @for (coup of coupsFrappes(); track coup) {
        <span class="coup"></span>
      }
      @for (coup of coupsAttendus(); track coup) {
        <span class="coup attendu"></span>
      }
    </div>
    <div class="actions">
      <button class="bouton-action" (click)="recommencer()">↺ Recommencer</button>
      <button class="bouton-action valider" (click)="valider()">✔ C'est fini</button>
    </div>
  `,
})
export class VueSyllabes {
  private readonly bip = inject(Bip);
  protected readonly partie = injecterPartie<QuestionSyllabes, number>();
  protected readonly question = this.partie.question();
  protected readonly coups = signal(0);
  protected readonly coupsFrappes = computed(() => intervalle(1, this.coups()));

  /** L'aide dessine un rond vide pour chaque coup qui manque. */
  protected readonly coupsAttendus = computed(() =>
    this.partie.indice() ? intervalle(this.coups() + 1, this.question.syllabes) : [],
  );

  protected taper(): void {
    if (this.partie.trouvee() || this.coups() >= COUPS_MAX) return;
    this.coups.update((n) => n + 1);
    this.bip.jouer(160 + this.coups() * 50);
  }

  protected recommencer(): void {
    if (!this.partie.trouvee()) this.coups.set(0);
  }

  protected valider(): void {
    if (this.coups() === 0) return;
    const correction = this.partie.repondre(this.coups());
    if (correction && !correction.juste) this.coups.set(0);
  }
}
