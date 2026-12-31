import { Component, computed, inject } from '@angular/core';
import { CHAPITRES, ETAPES } from './histoire';
import { PartieChateau } from './partie-chateau';

/** Le chemin de l'histoire, entre deux chapitres : ce qui est gagné, et ce qui attend l'enfant. */
@Component({
  selector: 'app-carte-chateau',
  template: `
    <h2 class="consigne">
      🏆 Bravo {{ partie.prenom() }}&nbsp;! Chapitre {{ chapitre() - 1 }} gagné
    </h2>
    <div class="scene">
      <div class="a-l-echelle dimensions">
        <div class="chapitres">
          @for (c of chapitres; track c.rang) {
            <section class="chapitre">
              <h3>{{ c.rang }}. {{ c.titre }}</h3>
              <ol>
                @for (e of c.epreuves; track e.id) {
                  @let gagnee = e.rang < partie.atteinte();
                  <li [class.gagnee]="gagnee" [class.a-venir]="!gagnee">
                    <span class="emoji" aria-hidden="true">{{ e.emoji }}</span>
                    {{ e.titre }}
                    @if (gagnee) {
                      <span class="coche" role="img" aria-label="Gagnée">✔</span>
                    }
                  </li>
                }
              </ol>
            </section>
          }
        </div>
      </div>
    </div>
    <button class="gros-bouton" (click)="partie.jouer()">▶ Chapitre {{ chapitre() }}</button>
  `,
  styleUrls: ['./epreuve.css', './carte-chateau.css'],
})
export class CarteChateau {
  protected readonly partie = inject(PartieChateau);
  protected readonly chapitre = computed(() => ETAPES[this.partie.atteinte()]?.chapitre ?? 1);
  protected readonly chapitres = CHAPITRES.map((chapitre) => ({
    ...chapitre,
    epreuves: ETAPES.map((e, rang) => ({ ...e, rang })).filter((e) => e.chapitre === chapitre.rang),
  }));
}
