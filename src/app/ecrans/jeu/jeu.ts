import { NgComponentOutlet } from '@angular/common';
import { Component, computed, effect, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Jeu, JEUX } from '../../catalogue';
import { niveauxPour } from '../../moteur/classe';
import { intervalle } from '../../moteur/hasard';
import { PartieEnCours } from '../../services/partie-en-cours';
import { Profils } from '../../services/profils';

/** L'écran commun à tous les jeux : la partie, puis le bilan. Les réglages sont pour le parent. */
@Component({
  selector: 'app-jeu',
  imports: [NgComponentOutlet, RouterLink],
  providers: [PartieEnCours],
  templateUrl: './jeu.html',
  styleUrls: ['./jeu.css', './reglages.css'],
})
export class EcranJeu {
  /** Vient de l'adresse : /jeu/combien donne id = « combien ». */
  readonly id = input.required<string>();

  protected readonly partie = inject(PartieEnCours);
  protected readonly jeu = computed(() => JEUX.find((j) => j.exercice.id === this.id()));
  private readonly classe = inject(Profils).actif()?.classe;
  protected readonly niveaux = computed(() =>
    niveauxPour(this.jeu()?.exercice.niveaux ?? [], this.classe),
  );
  protected readonly reglagesOuverts = linkedSignal({ source: this.jeu, computation: () => false });
  /** Position du niveau dans la liste, ou null pour le niveau automatique. */
  protected readonly niveauChoisi = linkedSignal<Jeu | undefined, number | null>({
    source: this.jeu,
    computation: () => null,
  });
  protected readonly modeChoisi = linkedSignal({ source: this.jeu, computation: () => 0 });
  protected readonly etoiles = computed(() => intervalle(0, this.partie.nbQuestions() - 1));
  protected readonly etoilesBilan = computed(() => {
    const bilan = this.partie.bilan();
    return bilan ? '★'.repeat(Math.ceil((bilan.score / bilan.total) * 5)) || '☆' : '';
  });
  /** La récompense de la partie qui vient de finir : un autocollant par jeu et par jour. */
  protected readonly autocollant = computed(() =>
    this.partie.bilan() ? this.partie.autocollantGagne() : null,
  );
  /** L'autre façon de jouer proposée après une partie, si le jeu en a plusieurs. */
  protected readonly modeSuivant = computed(() => {
    const modes = this.jeu()?.exercice.modes ?? [];
    return modes.length > 1 ? (this.modeChoisi() + 1) % modes.length : null;
  });

  constructor() {
    // La partie commence dès que le jeu est choisi, sans autre clic
    effect(() => {
      const jeu = this.jeu();
      if (jeu) void this.commencer(jeu);
    });
  }

  protected jouer(mode = this.modeChoisi()): void {
    const exercice = this.jeu()?.exercice;
    if (!exercice) return;
    this.modeChoisi.set(mode);
    this.reglagesOuverts.set(false);
    const niveau = this.niveauChoisi();
    this.partie.demarrer(
      exercice,
      exercice.modes[mode],
      niveau === null ? null : this.niveaux()[niveau],
    );
  }

  protected ouvrirReglages(): void {
    this.partie.suspendre();
    this.reglagesOuverts.set(true);
  }

  /** Reprend au dernier mode joué, une fois les anciennes parties lues. */
  private async commencer(jeu: Jeu): Promise<void> {
    await this.partie.prete;
    // L'enfant a pu repartir au menu, ou changer de jeu, pendant la lecture
    if (this.partie.fermee || jeu !== this.jeu()) return;
    const mode = this.partie.dernierMode(jeu.exercice.id);
    this.jouer(
      Math.max(
        jeu.exercice.modes.findIndex((m) => m.nom === mode),
        0,
      ),
    );
  }
}
