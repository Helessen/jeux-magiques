import { afterNextRender, Component, computed, ElementRef, inject, OnDestroy } from '@angular/core';
import { JEUX, nomDuJeu } from '../../catalogue';
import { ACTIVITES } from '../../donnees/activites';
import { convient } from '../../moteur/classe';
import { insecables } from '../../moteur/texte';
import { expliquerAide } from '../../suivi/aides';
import { trouverDifficultes } from '../../suivi/statistiques';
import { SuiviAffiche } from './suivi-affiche';

/** Pour chaque jeu de l'enfant, une activité avec de vrais objets, à faire avant l'écran. */
@Component({
  selector: 'app-onglet-activites',
  styleUrls: ['./onglet.css', './onglet-activites.css'],
  template: `
    <section class="bloc">
      <h3>Activités pour {{ prenom() }}</h3>
      <p>
        <strong>Toucher d'abord, l'écran ensuite.</strong> Avec ses mains, l'enfant apprend des
        choses qu'on ne peut pas lui expliquer. Il comprend avec ses mains.
      </p>
      <figure>
        <blockquote>« La main est l'instrument de l'intelligence. »</blockquote>
        <figcaption>Maria Montessori, conférences de Londres, 1946</figcaption>
      </figure>
      <p>
        Il doit d'abord manipuler, essayer et recommencer avec de vrais objets. Quand un enfant
        manipule, il ne s'occupe pas en attendant de réfléchir : il réfléchit en manipulant. Le
        geste précède souvent la pensée abstraite, puis la prépare.
      </p>
      <p>
        L'erreur avec les mains est une information, pas un échec : la tour qui tombe ou le jeton
        qui reste montrent à l'enfant ce qu'il peut essayer d'autre. Laisse-lui le temps de le voir
        et de recommencer, sans faire à sa place.
      </p>
      <p>
        L'application vient après, pour s'entraîner sur ce qu'il commence à maîtriser. En petite et
        en moyenne section, il a bien plus besoin de ses mains que d'un écran. Suis les étapes dans
        l'ordre, et passe à la suivante seulement quand la précédente est devenue facile, même si
        cela prend plusieurs jours. Avec les plus petits, évite ce qui peut s'avaler et reste à
        côté.
      </p>
    </section>
    <ul class="activites">
      @for (jeu of jeux(); track jeu.id) {
        <li class="bloc">
          <h3>
            <span aria-hidden="true">{{ jeu.emoji }}</span> {{ jeu.titre }}
          </h3>
          @if (jeu.pourAider) {
            <p class="difficile">🧱 {{ jeu.pourAider }}</p>
          }
          @if (jeu.difficiles) {
            <p class="difficile">
              Le plus utile pour {{ prenom() }} en ce moment : {{ jeu.difficiles }}
            </p>
          }
          <p>{{ insecables(jeu.activite.but) }}</p>
          <p><strong>Il faut :</strong> {{ insecables(jeu.activite.materiel) }}</p>
          <ol>
            @for (etape of jeu.activite.etapes; track etape.titre) {
              <li>
                <strong>{{ etape.titre }}.</strong> {{ insecables(etape.texte) }}
              </li>
            }
          </ol>
          <p class="conseil"><strong>À savoir :</strong> {{ insecables(jeu.activite.conseil) }}</p>
        </li>
      }
    </ul>
  `,
})
export class OngletActivites implements OnDestroy {
  private readonly affiche = inject(SuiviAffiche);
  protected readonly insecables = insecables;
  protected readonly prenom = computed(() => this.affiche.enfant()?.prenom);

  /**
   * Les jeux de sa classe. D'abord l'activité demandée depuis les résultats, puis celles qui aident
   * là où l'enfant bloque, même d'une classe précédente, puis celles où quelque chose est difficile.
   */
  protected readonly jeux = computed(() => {
    const difficultes = trouverDifficultes(this.affiche.seancesPeriode(), this.affiche.seuils());
    const classe = this.affiche.enfant()?.classe;
    const aides = this.affiche.aides();
    const demandee = this.affiche.activiteDemandee();
    const priorite = (jeu: { id: string; pourAider: string; difficiles: string }) =>
      jeu.id === demandee ? 3 : jeu.pourAider ? 2 : Number(!!jeu.difficiles);
    return JEUX.map(({ exercice }) => exercice)
      .map((exercice) => ({
        ...exercice,
        activite: ACTIVITES[exercice.id],
        pourAider: insecables(
          aides
            .filter((aide) => aide.activite === exercice.id)
            .map((aide) => expliquerAide(aide, nomDuJeu).titre)
            .join('. '),
        ),
        difficiles: [
          ...new Set(difficultes.filter((d) => d.exercice === exercice.id).map((d) => d.notion)),
        ]
          .slice(0, 3)
          .join(', '),
      }))
      .filter((jeu) => jeu.activite && (convient(jeu, classe) || priorite(jeu) > 0))
      .sort((a, b) => priorite(b) - priorite(a));
  });

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      // L'activité demandée est la première de la liste, sous une longue introduction
      if (this.affiche.activiteDemandee()) {
        element.querySelector('.activites > li')?.scrollIntoView?.();
      }
    });
  }

  /** La demande ne vaut qu'une fois. */
  ngOnDestroy(): void {
    this.affiche.activiteDemandee.set(null);
  }
}
