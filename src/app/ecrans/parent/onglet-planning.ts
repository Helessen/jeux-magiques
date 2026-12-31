import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { Profils } from '../../services/profils';
import { Suivi } from '../../services/suivi';
import { JOURS } from '../../suivi/dates';
import { Planning } from '../../suivi/planning';
import { nomComplet, Profil } from '../../suivi/profil';
import { nomDuJeu } from '../../catalogue';
import { EditeurPlanning } from './editeur-planning';
import { SuiviAffiche } from './suivi-affiche';

/** Le planning de l'enfant affiché, et sa copie vers les autres enfants. */
@Component({
  selector: 'app-onglet-planning',
  imports: [EditeurPlanning],
  templateUrl: './onglet-planning.html',
  styleUrls: ['./onglet.css', './onglet-planning.css'],
})
export class OngletPlanning {
  private readonly suivi = inject(Suivi);
  private readonly profils = inject(Profils);
  private readonly affiche = inject(SuiviAffiche);

  protected readonly enfant = this.affiche.enfant;
  protected readonly nom = computed(() => {
    const enfant = this.enfant();
    return enfant && nomComplet(enfant);
  });
  private readonly idEnfant = computed(() => this.enfant()?.id);
  protected readonly groupe = this.affiche.groupe;
  protected readonly autresEnfants = this.affiche.autresEnfants;
  /** Null avant la fin de la lecture : on ne modifie pas un planning qu'on n'a pas encore vu. */
  protected readonly planning = signal<Planning | null>(null);
  /** Un planning proposé, que le parent peut modifier. Rien n'est enregistré avant son accord. */
  protected readonly proposition = signal<Planning | null>(null);
  protected readonly peutProposer = computed(() => this.affiche.proposition() !== null);
  /** Les bases à revoir, marquées d'une brique dans la semaine proposée. */
  protected readonly bases = computed(() => new Set(this.affiche.revisions().map((r) => r.base)));
  /** La semaine proposée, en toutes lettres : elle suit les cases que le parent coche ou décoche. */
  protected readonly semaine = computed(() => {
    const bases = this.bases();
    return (this.proposition() ?? []).flatMap((jeux, i) =>
      jeux.length > 0
        ? [{ jour: JOURS[i], jeux: jeux.map((id) => (bases.has(id) ? '🧱 ' : '') + nomDuJeu(id)) }]
        : [],
    );
  });
  protected readonly remplace = computed(() => !!this.planning()?.some((jeux) => jeux.length > 0));
  /** La copie du planning vers les autres enfants : à demander, à confirmer, ou faite. */
  protected readonly copie = signal<'possible' | 'a-confirmer' | 'faite'>('possible');

  /** Vrai si un autre enfant n'a pas le même réglage pour le château : on peut alors le copier. */
  protected readonly chateauDifferent = computed(() => {
    const chateau = !!this.enfant()?.chateau;
    return this.autresEnfants().some((p) => !!p.chateau !== chateau);
  });

  constructor() {
    // Relancé par Angular chaque fois qu'un autre enfant est choisi
    effect(() => {
      const id = this.idEnfant();
      if (id) void this.charger(id);
    });
  }

  protected async changer(planning: Planning): Promise<void> {
    this.planning.set(planning);
    this.copie.set('possible');
    await this.garder(planning, [this.enfant()!]);
  }

  protected proposer(): void {
    this.proposition.set(this.affiche.proposition()?.planning ?? null);
  }

  protected async accepter(planning: Planning): Promise<void> {
    if (!(await this.garder(planning, [this.enfant()!]))) return;
    this.planning.set(planning);
    this.proposition.set(null);
    this.copie.set('possible');
  }

  protected async copier(): Promise<void> {
    const planning = this.planning();
    const autres = this.autresEnfants();
    if (!planning || !(await this.garder(planning, autres))) return;
    const seulementPrevus = !!this.enfant()?.seulementPrevus;
    if (await this.garderOption({ seulementPrevus }, autres)) this.copie.set('faite');
  }

  protected async changerOption(seulementPrevus: boolean): Promise<void> {
    this.copie.set('possible');
    await this.garderOption({ seulementPrevus }, [this.enfant()!]);
  }

  protected async changerChateau(chateau: boolean): Promise<void> {
    await this.garderOption({ chateau }, [this.enfant()!]);
  }

  protected async copierChateau(): Promise<void> {
    await this.garderOption({ chateau: !!this.enfant()?.chateau }, this.autresEnfants());
  }

  private async charger(id: string): Promise<void> {
    this.planning.set(null);
    this.proposition.set(null);
    this.copie.set('possible');
    try {
      const planning = await this.suivi.lirePlanning(id);
      // Un autre enfant a pu être choisi pendant la lecture
      if (id !== this.idEnfant()) return;
      this.planning.set(planning);
      if (untracked(this.affiche.propositionDemandee)) this.proposer();
      this.affiche.propositionDemandee.set(false);
    } catch (erreur) {
      this.affiche.signaler("Le planning n'a pas pu être lu sur cet appareil.", erreur);
    }
  }

  private async garder(planning: Planning, enfants: readonly Profil[]): Promise<boolean> {
    try {
      await Promise.all(enfants.map((p) => this.suivi.enregistrerPlanning(p.id, planning)));
      return true;
    } catch (erreur) {
      this.affiche.signaler("Le planning n'a pas pu être enregistré.", erreur);
      return false;
    }
  }

  private async garderOption(
    option: Pick<Profil, 'seulementPrevus' | 'chateau'>,
    enfants: readonly Profil[],
  ): Promise<boolean> {
    try {
      await Promise.all(enfants.map((p) => this.profils.modifier({ ...p, ...option })));
      return true;
    } catch (erreur) {
      this.affiche.signaler("L'option n'a pas pu être enregistrée.", erreur);
      return false;
    }
  }
}
