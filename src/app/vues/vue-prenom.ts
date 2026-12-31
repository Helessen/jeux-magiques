import { Component, inject, signal } from '@angular/core';
import { completer, QuestionPrenom } from '../exercices/prenom';
import { Bip } from '../services/bip';
import { injecterPartie } from '../services/partie-en-cours';
import { colonnes } from './cartes-reponse';

const COULEURS = ['#ff6b6b', '#ffa94d', '#51cf66', '#4dabf7', '#b197fc', '#f783ac'];

@Component({
  selector: 'app-vue-prenom',
  styleUrl: './vue-prenom.css',
  host: {
    class: 'a-l-echelle',
    '[style.--nombre]': 'mot.length',
    '[style.--colonnes]': 'colonnes(question.lettres.length)',
    '[style.--modele]': 'question.modele.image ? 160 : 120',
  },
  template: `
    <div class="modele" [class.image]="question.modele.image">{{ question.modele.texte }}</div>
    <div class="cases" [class.bon]="partie.trouvee()">
      @for (lettre of mot; track $index) {
        <div class="case" [class.remplie]="$index < ecrit().length">
          {{ $index < ecrit().length ? lettre : '' }}
        </div>
      }
    </div>
    <div class="rangee-choix">
      @for (lettre of question.lettres; track $index) {
        <button
          class="carte lettre"
          [style.background-color]="couleurs[$index % couleurs.length]"
          [class.utilisee]="utilisees().includes($index)"
          [class.eclaire]="partie.etape()?.cible === lettre && !utilisees().includes($index)"
          [class.secouee]="secouee() === $index"
          [disabled]="utilisees().includes($index)"
          (animationend)="secouee.set(null)"
          (click)="choisir($index)"
        >
          {{ lettre }}
        </button>
      }
    </div>
  `,
})
export class VuePrenom {
  private readonly bip = inject(Bip);
  protected readonly partie = injecterPartie<QuestionPrenom, string>();
  protected readonly question = this.partie.question();
  protected readonly mot = this.question.mot.texte;
  protected readonly couleurs = COULEURS;
  protected readonly colonnes = colonnes;

  protected readonly ecrit = signal(completer(this.mot, ''));
  /** Positions des lettres déjà placées : une même lettre peut être présente deux fois. */
  protected readonly utilisees = signal<readonly number[]>([]);
  protected readonly secouee = signal<number | null>(null);

  protected choisir(position: number): void {
    if (this.partie.trouvee()) return;
    const essai = this.ecrit() + this.question.lettres[position];
    if (!this.mot.startsWith(essai)) {
      // La lettre reste disponible : elle servira peut-être plus loin
      this.secouee.set(position);
      this.partie.repondre(essai);
      return;
    }
    this.partie.effacerIndice();
    this.ecrit.set(completer(this.mot, essai));
    this.utilisees.update((positions) => [...positions, position]);
    this.bip.jouer(500 + this.ecrit().length * 60);
    if (this.ecrit() === this.mot) this.partie.repondre(this.mot);
  }
}
