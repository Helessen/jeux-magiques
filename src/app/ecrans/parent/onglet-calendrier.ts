import { Component, computed, inject } from '@angular/core';
import { nomDuJeu } from '../../catalogue';
import { sansEmoji } from '../../moteur/texte';
import { ecrireHeure, ecrireJour, memeJour } from '../../suivi/dates';
import { compter } from '../../suivi/statistiques';
import { Calendrier } from './calendrier';
import { SuiviAffiche } from './suivi-affiche';

/** En bas des résultats : le mois, et le détail des parties du jour choisi. */
@Component({
  selector: 'app-onglet-calendrier',
  imports: [Calendrier],
  templateUrl: './onglet-calendrier.html',
  styleUrls: ['./onglet.css', './onglet-calendrier.css'],
})
export class OngletCalendrier {
  private readonly affiche = inject(SuiviAffiche);

  protected readonly seances = this.affiche.seances;
  protected readonly jour = this.affiche.jour;
  protected readonly nomJour = computed(() => ecrireJour(this.jour()));
  protected readonly seancesJour = computed(() =>
    this.affiche
      .seances()
      .filter((s) => memeJour(new Date(s.debut), this.jour()))
      .map((s) => ({
        debut: s.debut,
        heure: ecrireHeure(new Date(s.debut)),
        nom: nomDuJeu(s.exercice, s.mode),
        niveau: sansEmoji(s.niveau) + (s.automatique ? ', niveau automatique' : ''),
        reussies: compter([s]).reussies,
        questions: s.resultats.length,
        arretee: s.resultats.length < s.nbQuestions,
        aRevoir: s.resultats
          .filter((r) => r.erreurs > 0)
          .map((r) => r.notion)
          .join(', '),
      })),
  );
}
