import { Component, inject, output, signal } from '@angular/core';
import {
  enPourcentage,
  lireReperes,
  Reperes,
  REPERES_DE_BASE,
  Saison,
  saisonDe,
  SAISONS,
} from '../../suivi/seuils';
import { SuiviAffiche } from './suivi-affiche';

/** Les pourcentages de l'année, que l'adulte peut adapter à ses élèves. */
@Component({
  selector: 'app-reglage-reperes',
  styleUrls: ['./onglet.css', './reglage-reperes.css'],
  template: `
    <form novalidate (submit)="valider($event)">
      <h4>Modifier les repères</h4>
      <p class="note">
        Ils sont les mêmes pour tous les enfants de cet appareil. 👉 montre la période en cours.
      </p>
      @for (saison of saisons; track saison.id) {
        <fieldset [class.actuelle]="saison.id === actuelle">
          <legend>{{ (saison.id === actuelle ? '👉 ' : '') + saison.nom }}</legend>
          <label>
            À travailler : moins de
            <span
              ><input
                type="text"
                inputmode="numeric"
                maxlength="3"
                [name]="saison.id + '-travailler'"
                [value]="pourcent(depart()[saison.id].travailler)"
              />
              %</span
            >
          </label>
          <label>
            À l'aise : au moins
            <span
              ><input
                type="text"
                inputmode="numeric"
                maxlength="3"
                [name]="saison.id + '-aisance'"
                [value]="pourcent(depart()[saison.id].aisance)"
              />
              %</span
            >
          </label>
        </fieldset>
      }
      <fieldset class="large">
        <legend>Toute l'année</legend>
        <label>
          Proposer de revoir la pratique si les premiers essais ne dépassent pas
          <span
            ><input
              type="text"
              inputmode="numeric"
              maxlength="3"
              name="premiersEssais"
              [value]="pourcent(depart().premiersEssais)"
            />
            %</span
          >
        </label>
      </fieldset>
      <div class="actions">
        <button class="bouton-action valider">Enregistrer</button>
        <button type="button" class="pastille" (click)="ferme.emit()">Annuler</button>
        <button type="button" class="pastille" (click)="revenir()">
          ↺ Revenir aux valeurs de base
        </button>
        <span role="status">{{ message() }}</span>
      </div>
    </form>
  `,
})
export class ReglageReperes {
  private readonly affiche = inject(SuiviAffiche);
  readonly ferme = output();

  protected readonly saisons = SAISONS;
  protected readonly actuelle = saisonDe(new Date());
  protected readonly pourcent = enPourcentage;
  protected readonly depart = signal(this.affiche.reperes());
  protected readonly message = signal('');

  protected valider(evenement: Event): void {
    evenement.preventDefault();
    const champs = new FormData(evenement.target as HTMLFormElement);
    const lire = (nom: string) => String(champs.get(nom));
    const de = (saison: Saison) => ({
      travailler: lire(`${saison}-travailler`),
      aisance: lire(`${saison}-aisance`),
    });
    const lus = lireReperes({
      automne: de('automne'),
      hiver: de('hiver'),
      printemps: de('printemps'),
      premiersEssais: lire('premiersEssais'),
    });
    if (typeof lus === 'string') this.message.set(lus);
    else void this.garder(lus);
  }

  protected revenir(): void {
    void this.garder(REPERES_DE_BASE);
  }

  private async garder(reperes: Reperes): Promise<void> {
    if (await this.affiche.garderReperes(reperes)) this.ferme.emit();
  }
}
