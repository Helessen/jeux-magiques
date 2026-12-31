import { Component, computed, inject, input, output, signal } from '@angular/core';
import { Profils } from '../../services/profils';
import { Echeances, JOURS_RAPPEL } from '../../services/echeances';
import { ecrireDate, lireJour, depuisJour } from '../../suivi/dates';
import {
  ecrireDelai,
  estPassee,
  Groupe,
  joursRestants,
  lireNomGroupe,
  LONGUEUR_GROUPE,
  premiereExpiration,
  proposerNom,
} from '../../suivi/groupe';

type Action = 'nouveau' | 'modifier' | 'supprimer';

/** Sépare les enfants par classe ou par année scolaire. */
@Component({
  selector: 'app-gestion-groupes',
  templateUrl: './gestion-groupes.html',
  styleUrls: ['./onglet.css', './gestion-enfants.css', './donnees.css'],
})
export class GestionGroupes {
  protected readonly profils = inject(Profils);
  protected readonly echeances = inject(Echeances);

  /** Le groupe affiché, s'il y en a un. */
  readonly groupe = input<Groupe>();
  /** L'identifiant d'un groupe à afficher : il vient d'être créé. */
  readonly cree = output<string>();
  /** Des enfants ont pu disparaître avec leur groupe. */
  readonly supprime = output();

  protected readonly longueur = LONGUEUR_GROUPE;
  protected readonly action = signal<Action | null>(null);
  protected readonly message = signal('');
  protected readonly enfants = computed(() => this.profils.enfantsDe(this.groupe()).length);
  protected readonly joue = computed(() => this.groupe()?.id === this.profils.groupeActif()?.id);
  /** Sans autre groupe, on supprime la séparation et non les enfants. */
  protected readonly seul = computed(() => this.profils.groupes().length === 1);
  protected readonly nomPropose = computed(() =>
    this.action() === 'modifier'
      ? this.groupe()!.nom
      : proposerNom(this.profils.groupes(), new Date()),
  );

  /** Demain au plus tôt : une date déjà passée effacerait tout de suite. */
  protected readonly premiereDate = premiereExpiration(new Date());
  protected readonly dateActuelle = computed(() =>
    this.action() === 'modifier' ? (this.groupe()?.expiration ?? '') : '',
  );
  /** « le 31 août 2027 », et le délai quand la date approche. */
  protected readonly echeance = computed(() => {
    const expiration = this.groupe()?.expiration;
    if (!expiration) return null;
    const jours = joursRestants(expiration, new Date());
    return {
      date: ecrireDate(depuisJour(expiration)),
      delai: jours <= JOURS_RAPPEL ? ecrireDelai(jours) : null,
    };
  });
  protected readonly ecrireDate = (ms: number) => ecrireDate(new Date(ms));

  protected demander(action: Action | null): void {
    this.action.set(action);
    this.message.set('');
  }

  protected async valider(
    evenement: Event,
    saisie: string,
    champDate: HTMLInputElement,
  ): Promise<void> {
    evenement.preventDefault();
    const modifie = this.action() === 'modifier' ? this.groupe() : undefined;
    const autres = this.profils.groupes().filter((g) => g !== modifie);
    const nom = lireNomGroupe(saisie, autres);
    if (!nom) {
      this.message.set("Écris un nom qui n'est pas déjà utilisé.");
      return;
    }
    const expiration = lireJour(champDate.value) ?? undefined;
    // Une date à moitié remplie arrive vide : le navigateur la signale à part
    if (champDate.validity.badInput || (expiration && estPassee(expiration, new Date()))) {
      this.message.set('Choisis une date à partir de demain, ou laisse la case vide.');
      return;
    }
    await this.tenter(async () => {
      if (modifie) await this.profils.modifierGroupe({ ...modifie, nom, expiration });
      else this.cree.emit((await this.profils.ajouterGroupe(nom, expiration)).id);
    });
  }

  protected async supprimer(): Promise<void> {
    await this.tenter(async () => {
      await this.profils.supprimerGroupe(this.groupe()!.id);
      this.supprime.emit();
    });
  }

  private async tenter(action: () => Promise<void>): Promise<void> {
    try {
      await action();
      this.demander(null);
    } catch (erreur) {
      console.error(erreur);
      this.message.set("Le changement n'a pas pu être enregistré sur cet appareil.");
    }
  }
}
