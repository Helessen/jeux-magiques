import { computed, inject, Injectable, signal } from '@angular/core';
import { Profils } from '../services/profils';
import { Suivi } from '../services/suivi';
import { Difficulte, ETAPES, Resultat } from './histoire';
import { Personnage, PERSONNAGE_DE_DEPART } from './personnage';

/** Où l'enfant se retrouve quand il s'est trop trompé : l'épreuve attend qu'il s'en sorte. */
export type Detour = 'cachot' | 'gardes';

/** L'écran affiché. */
export type Ecran = 'difficulte' | 'personnage' | 'epreuve' | 'carte' | 'fete';

/** La partie en cours, et sa sauvegarde après chaque épreuve. */
@Injectable({ providedIn: 'root' })
export class PartieChateau {
  private readonly profils = inject(Profils);
  private readonly suivi = inject(Suivi);
  private sortir: (() => void) | null = null;

  readonly personnage = signal<Personnage>(PERSONNAGE_DE_DEPART);
  readonly prenom = computed(() => this.profils.actif()?.prenom ?? '');
  readonly difficulte = signal<Difficulte>(1);
  readonly ecran = signal<Ecran>('difficulte');
  /** Le nombre d'épreuves gagnées, donc aussi le rang de la suivante. */
  readonly atteinte = signal(0);
  /** Les résultats de la partie, par épreuve. */
  readonly resultats = signal<Readonly<Record<string, readonly Resultat[]>>>({});
  readonly detour = signal<Detour | null>(null);
  readonly finie = computed(() => this.atteinte() === ETAPES.length);

  /** Retrouve l'histoire de l'enfant qui joue, s'il l'a commencée. */
  async charger(): Promise<void> {
    this.personnage.set(PERSONNAGE_DE_DEPART);
    this.difficulte.set(1);
    this.atteinte.set(0);
    this.resultats.set({});
    this.detour.set(null);
    this.ecran.set('difficulte');
    try {
      const gardee = await this.suivi.lireChateau(this.profils.actif()?.id ?? '');
      // L'enfant a pu commencer à jouer pendant la lecture
      if (!gardee || this.ecran() !== 'difficulte') return;
      this.personnage.set(gardee.personnage);
      this.difficulte.set(gardee.difficulte);
      this.atteinte.set(gardee.atteinte);
      this.resultats.set(gardee.resultats);
    } catch (erreur) {
      console.error('Partie du château illisible', erreur);
    }
  }

  changer(modif: Partial<Personnage>): void {
    this.personnage.update((personnage) => ({ ...personnage, ...modif }));
  }

  /** Une nouvelle histoire, avec le même personnage. */
  choisir(difficulte: Difficulte): void {
    this.difficulte.set(difficulte);
    this.atteinte.set(0);
    this.resultats.set({});
    this.ecran.set('personnage');
  }

  /** Commence l'histoire, ou la reprend où elle s'était arrêtée. */
  jouer(): void {
    this.detour.set(null);
    this.ecran.set(this.finie() ? 'fete' : 'epreuve');
    this.sauver();
  }

  noter(epreuve: string, resultats: readonly Resultat[]): void {
    this.resultats.update((tous) => ({ ...tous, [epreuve]: resultats }));
  }

  /** L'épreuve est gagnée. Entre deux chapitres, on regarde la carte. */
  suivante(): void {
    if (this.ecran() !== 'epreuve') return;
    const chapitre = ETAPES[this.atteinte()].chapitre;
    this.atteinte.update((n) => n + 1);
    if (this.finie()) this.ecran.set('fete');
    else if (ETAPES[this.atteinte()].chapitre !== chapitre) this.ecran.set('carte');
    this.sauver();
  }

  /** Se termine quand l'enfant est sorti du cachot, ou a battu les gardes. */
  async devier(detour: Detour): Promise<void> {
    this.detour.set(detour);
    await new Promise<void>((fini) => (this.sortir = fini));
  }

  liberer(): void {
    this.detour.set(null);
    this.sortir?.();
    this.sortir = null;
  }

  private sauver(): void {
    this.suivi
      .enregistrerChateau(this.profils.actif()?.id ?? '', {
        personnage: this.personnage(),
        difficulte: this.difficulte(),
        atteinte: this.atteinte(),
        resultats: this.resultats(),
      })
      .catch((erreur) => console.error("La partie du château n'a pas été enregistrée", erreur));
  }
}
