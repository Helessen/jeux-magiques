import { Component, computed, input } from '@angular/core';
import { ecrireDuree } from '../../suivi/dates';
import {
  estEtiquetee,
  etiqueter,
  legendeMoyenne,
  nommerColonne,
  resumerRegularite,
  TempsDeJeu,
  TITRES,
} from '../../suivi/temps';

/** Une colonne par jour, avec la moyenne en pointillés. Le détail s'affiche au survol. */
@Component({
  selector: 'app-graphique-temps',
  styleUrls: ['./onglet.css', './graphique-temps.css'],
  template: `
    <div class="entete">
      <h3>{{ titre() }}</h3>
      <p>{{ regularite() }}</p>
      <p class="moyenne-texte">{{ moyenne() }}</p>
    </div>
    <div class="graphique">
      @for (g of graduations(); track g.hauteur) {
        <div class="graduation" [style.bottom.%]="g.hauteur">
          <span>{{ g.texte }}</span>
        </div>
      }
      <ol>
        @for (c of colonnes(); track c.nom) {
          <li tabindex="0" [attr.aria-label]="c.nom + ' : ' + c.detail">
            <span class="colonne" [style.height.%]="c.hauteur">
              @if (c.valeur) {
                <span class="valeur">{{ c.valeur }}</span>
              }
            </span>
            <span class="date">{{ c.date }}</span>
            <span class="bulle" [class.a-gauche]="$index > colonnes().length / 2">
              <strong>{{ c.nom }}</strong><br />{{ c.detail }}
            </span>
          </li>
        }
      </ol>
      <div class="moyenne" [style.bottom.%]="hauteur(temps().moyenne)"></div>
    </div>
  `,
})
export class GraphiqueTemps {
  readonly temps = input.required<TempsDeJeu>();

  protected readonly titre = computed(() => TITRES[this.temps().pas]);
  protected readonly regularite = computed(() => resumerRegularite(this.temps()));
  protected readonly moyenne = computed(() => legendeMoyenne(this.temps()));
  protected readonly graduations = computed(() =>
    this.temps().graduations.map((duree) => ({
      hauteur: this.hauteur(duree),
      texte: duree === 0 ? '0' : ecrireDuree(duree),
    })),
  );
  protected readonly colonnes = computed(() => {
    const temps = this.temps();
    const peu = temps.colonnes.length <= 10;
    return temps.colonnes.map((colonne, i) => {
      const { debut, duree, parties } = colonne;
      const ecrite = ecrireDuree(duree);
      return {
        nom: nommerColonne(temps.pas, debut),
        detail:
          parties === 0 ? 'pas de jeu' : `${ecrite}, ${parties} partie${parties > 1 ? 's' : ''}`,
        hauteur: this.hauteur(duree),
        // S'il y a trop de colonnes, la durée se lit seulement au survol
        valeur: peu && parties > 0 ? ecrite : '',
        date: estEtiquetee(temps, i) ? etiqueter(temps, colonne) : '',
      };
    });
  });

  /** En pourcentage de la hauteur du graphique. */
  protected hauteur(duree: number): number {
    return (duree / this.temps().graduations.at(-1)!) * 100;
  }
}
