import { Component, computed, inject, output, signal } from '@angular/core';
import { nomDuJeu } from '../../catalogue';
import {
  Etat,
  jeuxATravailler,
  JOURS_OBSERVES,
  NOMS_DOMAINES,
  NOMS_ETATS,
} from '../../suivi/points';
import { AIDES_AFFICHEES, expliquerAide } from '../../suivi/aides';
import { expliquerSeuils } from '../../suivi/seuils';
import { insecables } from '../../moteur/texte';
import { ReglageReperes } from './reglage-reperes';
import { SuiviAffiche } from './suivi-affiche';

export const IMAGES_ETATS: Record<Etat, string> = {
  inconnu: '⏳',
  'a-travailler': '🎯',
  'en-progres': '🌱',
  'a-l-aise': '🌟',
};

/** En haut des résultats : la lecture et les maths en un coup d'œil, et les jeux à travailler. */
@Component({
  selector: 'app-points-a-travailler',
  imports: [ReglageReperes],
  styleUrls: ['./onglet.css', './etats.css', './points-a-travailler.css'],
  template: `
    <div class="titre-rubrique">
      <h3>Points à travailler</h3>
      @if (affiche.proposition()) {
        <button class="pastille" (click)="planningDemande.emit()">
          💡 Proposer un planning adapté
        </button>
      }
    </div>
    <div class="domaines">
      @for (domaine of domaines(); track domaine.nom) {
        <section [class]="domaine.etat">
          <h4>{{ domaine.nom }}</h4>
          <p>
            <span aria-hidden="true">{{ domaine.image }}</span>
            <strong>{{ ' ' + domaine.nomEtat }}</strong>
            @if (domaine.etat !== 'inconnu' && domaine.questions > 0) {
              <span class="score">
                : {{ domaine.reussies }} sur {{ domaine.questions }} du premier coup</span
              >
            }
          </p>
          @if (domaine.jeux) {
            <p>Jeux à travailler : {{ domaine.jeux }}</p>
          } @else if (domaine.etat === 'inconnu') {
            <p>Il faut au moins 3 parties et 20 questions pour se faire une idée.</p>
          }
          @for (aide of domaine.aides; track aide.jeu) {
            <div class="aide">
              <p>
                <span aria-hidden="true">🧱</span><strong> {{ aide.titre }}</strong>
              </p>
              <ul>
                @for (conseil of aide.conseils; track conseil) {
                  <li>{{ conseil }}</li>
                }
              </ul>
              <button class="pastille" (click)="voirActivite(aide.activite)">
                🖐️ Voir l'activité
              </button>
            </div>
          }
        </section>
      }
    </div>
    <p class="note">
      Sur les {{ jours }} derniers jours. Ce sont des résultats de jeux, pas une évaluation : la
      fatigue ou l'envie du moment comptent aussi. Les erreurs au niveau le plus difficile, quand
      l'enfant y est arrivé tout seul, ne sont pas comptées. {{ seuils() }}
    </p>
    @if (reglage()) {
      <app-reglage-reperes (ferme)="reglage.set(false)" />
    } @else {
      <button class="pastille" (click)="reglage.set(true)">✏️ Modifier les repères</button>
    }
  `,
})
export class PointsATravailler {
  protected readonly affiche = inject(SuiviAffiche);
  readonly planningDemande = output();
  readonly activiteDemandee = output();

  protected readonly jours = JOURS_OBSERVES;
  protected readonly seuils = computed(() =>
    insecables(expliquerSeuils(new Date(), this.affiche.reperes())),
  );
  /** Vrai pendant que l'adulte modifie les pourcentages. */
  protected readonly reglage = signal(false);
  protected readonly domaines = computed(() =>
    this.affiche.bilans().map((bilan) => ({
      nom: NOMS_DOMAINES[bilan.categorie],
      etat: bilan.etat,
      image: IMAGES_ETATS[bilan.etat],
      nomEtat: NOMS_ETATS[bilan.etat],
      questions: bilan.compte.questions,
      reussies: bilan.compte.reussies,
      jeux: jeuxATravailler(bilan)
        .slice(0, 3)
        .map((jeu) => nomDuJeu(jeu.id))
        .join(', '),
      aides: this.affiche
        .aides()
        .filter(({ jeu }) => bilan.jeux.some((b) => b.id === jeu))
        .slice(0, AIDES_AFFICHEES)
        .map((aide) => {
          const { titre, conseils } = expliquerAide(aide, nomDuJeu);
          return { ...aide, titre: insecables(titre), conseils: conseils.map(insecables) };
        }),
    })),
  );

  protected voirActivite(jeu: string): void {
    this.affiche.activiteDemandee.set(jeu);
    this.activiteDemandee.emit();
  }
}
