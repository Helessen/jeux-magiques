import { Component, computed, inject } from '@angular/core';
import { insecables } from '../../moteur/texte';
import { ecrireDate } from '../../suivi/dates';
import { enPourcentage, Seuils } from '../../suivi/seuils';
import { SuiviAffiche } from './suivi-affiche';

/** Une bulle qui prévient l'adulte quand les repères changent, jusqu'à ce qu'il l'ait lue. */
@Component({
  selector: 'app-annonce-reperes',
  styleUrls: ['./onglet.css', './annonce-reperes.css'],
  template: `
    @if (annonce(); as a) {
      <aside class="annonce" aria-label="Changement des repères">
        <h4>💬 {{ a.titre }}</h4>
        <ul>
          @for (ligne of a.lignes; track ligne.nom) {
            <li>
              {{ ligne.nom }} <strong>{{ ligne.apres }}&nbsp;%</strong> de réussite du premier coup
              @if (ligne.avant !== ligne.apres) {
                (au lieu de {{ ligne.avant }}&nbsp;%)
              }
            </li>
          }
        </ul>
        <p class="note">{{ insecables(a.explication) }}</p>
        <button class="pastille" (click)="affiche.garderAnnonceLue(a.id)">J'ai compris</button>
      </aside>
    }
  `,
})
export class AnnonceReperes {
  protected readonly affiche = inject(SuiviAffiche);
  protected readonly insecables = insecables;

  protected readonly annonce = computed(() => {
    const annonce = this.affiche.annonce();
    if (!annonce) return null;
    const { id, debut, avenir, avant, apres } = annonce;
    const monte = apres.travailler >= avant.travailler && apres.aisance >= avant.aisance;
    const baisse = apres.travailler <= avant.travailler && apres.aisance <= avant.aisance;
    const verbe = monte
      ? ['vont monter', 'ont monté']
      : baisse
        ? ['vont baisser', 'ont baissé']
        : ['vont changer', 'ont changé'];
    const jour = ecrireDate(debut).replace(/^1 /, '1er ');
    const ligne = (nom: string, cle: keyof Seuils) => ({
      nom,
      avant: enPourcentage(avant[cle]),
      apres: enPourcentage(apres[cle]),
    });
    return {
      id,
      titre: `Les repères ${verbe[avenir ? 0 : 1]} le ${jour}`,
      lignes: [
        ligne('« À travailler » : moins de', 'travailler'),
        ligne("« À l'aise » : au moins", 'aisance'),
      ],
      explication: monte
        ? "C'est normal de moins réussir en début d'année, et on attend un peu plus de l'enfant au fil des mois. Un jeu peut donc passer « à travailler » sans que l'enfant ait moins bien joué. Tu peux changer ces pourcentages avec « Modifier les repères », sous les points à travailler."
        : "Un jeu peut donc changer de couleur sans que l'enfant ait joué autrement. Tu peux changer ces pourcentages avec « Modifier les repères », sous les points à travailler.",
    };
  });
}
