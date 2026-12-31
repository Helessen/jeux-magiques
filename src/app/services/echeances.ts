import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Groupe, joursRestants } from '../suivi/groupe';
import { Profils } from './profils';

/** Un groupe effacé : on ne garde que de quoi prévenir le parent, sans le nom des enfants. */
export interface Effacement {
  nom: string;
  enfants: number;
  /** Le moment de l'effacement, en millisecondes. */
  date: number;
  /** Le message a été fermé. L'espace parent le garde, car un enfant a pu le fermer. */
  vu?: boolean;
}

const CLE_EFFACES = 'groupes-effaces';
const CLE_RAPPELS = 'rappels-vus';

/** Le message de rappel s'affiche une semaine avant, puis la veille. */
const RAPPELS = [1, 7];
/** L'espace parent, lui, prévient pendant tout le dernier mois. */
export const JOURS_RAPPEL = 30;

/** Les écrans où un groupe peut disparaître sans interrompre une partie. */
const ECRANS_CALMES = ['/', '/profils'];

const lire = <T>(cle: string, vide: T): T => {
  try {
    return JSON.parse(localStorage.getItem(cle) ?? '') as T;
  } catch {
    return vide;
  }
};

/** Efface les groupes à la date choisie, et prévient avant et après. */
@Injectable({ providedIn: 'root' })
export class Echeances {
  private readonly profils = inject(Profils);
  private readonly routeur = inject(Router);
  private verification: Promise<void> | null = null;

  /** Gardé sur l'appareil : le message revient tant que personne ne l'a lu. */
  private readonly _effaces = signal(lire<Effacement[]>(CLE_EFFACES, []));
  readonly effaces = this._effaces.asReadonly();
  /** Ceux dont le message n'a pas encore été fermé. */
  readonly nouveaux = computed(() => this._effaces().filter((e) => !e.vu));
  private readonly _rappel = signal<Groupe | null>(null);
  /** Le groupe bientôt effacé dont il faut parler maintenant. */
  readonly rappel = this._rappel.asReadonly();

  /**
   * Chaque changement d'écran vérifie déjà les dates. Reste une tablette rallumée, ou un ordinateur
   * laissé sur le menu pendant plusieurs jours.
   */
  demarrer(): void {
    const verifier = () => void this.verifierSurPlace();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') verifier();
    });
    setInterval(verifier, 3_600_000);
  }

  /** Deux écrans qui vérifient en même temps partagent la même réponse. */
  verifier(): Promise<void> {
    this.verification ??= this.appliquerDates().finally(() => (this.verification = null));
    return this.verification;
  }

  marquerVus(): void {
    this.garder(this._effaces().map((e) => ({ ...e, vu: true })));
  }

  oublierEffaces(): void {
    this.garder([]);
  }

  rappelLu(): void {
    const groupe = this._rappel()!;
    const encore = new Set(this.profils.groupes().map((g) => g.id));
    const vus = Object.entries(lire<Record<string, string>>(CLE_RAPPELS, {}));
    localStorage.setItem(
      CLE_RAPPELS,
      JSON.stringify({
        ...Object.fromEntries(vus.filter(([id]) => encore.has(id))),
        [groupe.id]: this.etape(groupe, new Date()),
      }),
    );
    this._rappel.set(this.chercherRappel(new Date()));
  }

  private async appliquerDates(): Promise<void> {
    await this.profils.charger();
    try {
      const maintenant = new Date();
      const effaces = await this.profils.effacerGroupesPasses(maintenant);
      if (effaces.length > 0) {
        this.garder([...effaces.map((e) => ({ ...e, date: Date.now() })), ...this._effaces()]);
      }
      this._rappel.set(this.chercherRappel(maintenant));
    } catch (erreur) {
      // On réessaiera au prochain écran : l'enfant peut jouer en attendant
      console.error("Un groupe n'a pas pu être effacé", erreur);
    }
  }

  private async verifierSurPlace(): Promise<void> {
    if (!ECRANS_CALMES.includes(this.routeur.url)) return;
    const avant = this._effaces().length;
    await this.verifier();
    // L'enfant affiché a peut-être disparu avec son groupe
    if (this._effaces().length !== avant) await this.routeur.navigateByUrl('/profils');
  }

  private chercherRappel(maintenant: Date): Groupe | null {
    const vus = lire<Record<string, string>>(CLE_RAPPELS, {});
    return (
      this.profils.groupes().find((g) => {
        const etape = this.etape(g, maintenant);
        return etape !== null && vus[g.id] !== etape;
      }) ?? null
    );
  }

  /** La date et le rappel atteint : si le parent change la date, le rappel recommence. */
  private etape({ expiration }: Groupe, maintenant: Date): string | null {
    if (!expiration) return null;
    const rappel = RAPPELS.find((jours) => joursRestants(expiration, maintenant) <= jours);
    return rappel === undefined ? null : `${expiration} ${rappel}`;
  }

  private garder(effaces: Effacement[]): void {
    this._effaces.set(effaces);
    localStorage.setItem(CLE_EFFACES, JSON.stringify(effaces));
  }
}
