import { Component, computed, input, model, signal } from '@angular/core';
import {
  debutDuJour,
  ecrireDuree,
  ecrireJour,
  ecrireMois,
  JOURS,
  memeJour,
  semainesDuMois,
} from '../../suivi/dates';
import { Seance } from '../../suivi/seance';
import { compter } from '../../suivi/statistiques';

/** Un mois d'activités. Toucher un jour le sélectionne. */
@Component({
  selector: 'app-calendrier',
  styleUrl: './calendrier.css',
  template: `
    <div class="mois">
      <button aria-label="Mois précédent" (click)="changerMois(-1)">‹</button>
      <h4 aria-live="polite">{{ titre() }}</h4>
      <button aria-label="Mois suivant" (click)="changerMois(1)">›</button>
    </div>
    <div class="grille">
      @for (jour of jours; track jour) {
        <div class="entete">{{ jour.slice(0, 3) }}</div>
      }
      @for (cellule of cellules(); track cellule.date.getTime()) {
        <button
          class="jour"
          [class.hors-mois]="cellule.horsMois"
          [class.actif]="cellule.parties > 0"
          [class.choisi]="cellule.choisi"
          [attr.aria-pressed]="cellule.choisi"
          [attr.aria-label]="cellule.description"
          (click)="jour.set(cellule.date)"
        >
          <span class="numero">{{ cellule.date.getDate() }}</span>
          @if (cellule.parties > 0) {
            <span class="parties"
              >{{ cellule.parties }} jeu{{ cellule.parties > 1 ? 'x' : '' }}</span
            >
          }
        </button>
      }
    </div>
  `,
})
export class Calendrier {
  readonly seances = input.required<readonly Seance[]>();
  readonly jour = model.required<Date>();

  protected readonly jours = JOURS;
  private readonly mois = signal(new Date());
  protected readonly titre = computed(() => ecrireMois(this.mois()));
  protected readonly cellules = computed(() =>
    semainesDuMois(this.mois())
      .flat()
      .map((date) => {
        const duJour = this.seances().filter((s) => memeJour(new Date(s.debut), date));
        const activite =
          duJour.length > 0
            ? `${duJour.length} jeu${duJour.length > 1 ? 'x' : ''}, ${ecrireDuree(compter(duJour).duree)}`
            : 'aucune activité';
        return {
          date,
          parties: duJour.length,
          horsMois: date.getMonth() !== this.mois().getMonth(),
          choisi: memeJour(date, this.jour()),
          description: `${ecrireJour(date)} : ${activite}`,
        };
      }),
  );

  protected changerMois(decalage: number): void {
    this.mois.update((mois) =>
      debutDuJour(new Date(mois.getFullYear(), mois.getMonth() + decalage, 1)),
    );
  }
}
