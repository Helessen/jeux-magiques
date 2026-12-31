import { Component, inject, OnDestroy, signal } from '@angular/core';
import { CarteMemory, QuestionMemory, ReponseMemory, TOUT_MONTRER } from '../exercices/memory';
import { Bip } from '../services/bip';
import { injecterPartie } from '../services/partie-en-cours';

/** Le temps de regarder deux cartes différentes avant qu'elles se cachent. */
const DUREE_REGARD = 1300;

/** Pour chaque nombre de cartes, les colonnes d'un écran en largeur. En hauteur, on inverse. */
const COLONNES: Record<number, number> = { 4: 2, 6: 3, 8: 4, 12: 4 };

@Component({
  selector: 'app-vue-memory',
  host: {
    class: 'a-l-echelle',
    '[style.--grand]': 'colonnes',
    '[style.--petit]': 'cartes.length / colonnes',
  },
  styleUrl: './vue-memory.css',
  template: `
    <div class="tapis">
      @for (carte of cartes; track carte) {
        <button
          class="carte-memory"
          [attr.aria-label]="estVisible(carte) ? carte.mot.nom : 'Carte cachée ' + ($index + 1)"
          [class.visible]="estVisible(carte)"
          [class.trouvee]="trouvees().includes(carte)"
          (click)="retourner(carte)"
        >
          {{ estVisible(carte) ? carte.mot.emoji : '?' }}
        </button>
      }
    </div>
  `,
})
export class VueMemory implements OnDestroy {
  private readonly bip = inject(Bip);
  private readonly partie = injecterPartie<QuestionMemory, ReponseMemory>();
  protected readonly cartes = this.partie.question().paires;
  protected readonly colonnes = COLONNES[this.cartes.length];
  protected readonly trouvees = signal<readonly CarteMemory[]>([]);
  /** Une ou deux cartes que l'enfant vient de retourner. */
  private readonly retournees = signal<readonly CarteMemory[]>([]);
  private readonly dejaVues = new Set<CarteMemory>();
  private oublis = 0;
  private minuteur: ReturnType<typeof setTimeout> | undefined;

  ngOnDestroy(): void {
    clearTimeout(this.minuteur);
  }

  protected estVisible(carte: CarteMemory): boolean {
    return (
      this.trouvees().includes(carte) ||
      this.retournees().includes(carte) ||
      this.partie.etape()?.cible === TOUT_MONTRER
    );
  }

  protected retourner(carte: CarteMemory): void {
    if (this.partie.trouvee() || this.trouvees().includes(carte)) return;
    // Pressé, l'enfant touche une troisième carte : les deux premières se cachent aussitôt
    if (this.retournees().length === 2) this.cacher();
    if (this.retournees().includes(carte)) return;
    this.partie.effacerIndice();
    this.retournees.update((cartes) => [...cartes, carte]);
    this.bip.jouer(600);
    const [premiere, seconde] = this.retournees();
    if (seconde) this.comparer(premiere, seconde);
    this.dejaVues.add(carte);
  }

  private comparer(premiere: CarteMemory, seconde: CarteMemory): void {
    if (premiere.mot === seconde.mot) {
      this.trouvees.update((cartes) => [...cartes, premiere, seconde]);
      this.retournees.set([]);
      this.bip.jouer(900);
      if (this.trouvees().length === this.cartes.length) this.partie.repondre('fini');
      return;
    }
    this.minuteur = setTimeout(() => this.cacher(), DUREE_REGARD);
    this.noterOubli(premiere);
  }

  private cacher(): void {
    clearTimeout(this.minuteur);
    this.retournees.set([]);
  }

  /** L'enfant avait déjà vu la jumelle de sa première carte, mais il en a touché une autre. */
  private noterOubli(premiere: CarteMemory): void {
    const jumelle = this.cartes.find((c) => c !== premiere && c.mot === premiere.mot)!;
    if (!this.dejaVues.has(jumelle)) return;
    // Quelques oublis sont normaux : autant que de paires
    if (++this.oublis % (this.cartes.length / 2) === 0) this.partie.repondre('oublis');
  }
}
