import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Jeu, JEUX } from '../../catalogue';
import { CaseChateau } from '../../chateau/case-chateau';
import { convient, estVoisin, parClasse } from '../../moteur/classe';
import { Profils } from '../../services/profils';
import { Suivi } from '../../services/suivi';
import { positionDansSemaine } from '../../suivi/dates';
import { autocollantsDuJour } from '../../suivi/album';
import { jeuxFinisLe, jeuxOuverts } from '../../suivi/planning';
import { nomAffiche } from '../../suivi/profil';

interface JeuPrevu {
  jeu: Jeu;
  fait: boolean;
}

@Component({
  selector: 'app-menu',
  imports: [CaseChateau, NgTemplateOutlet, RouterLink],
  templateUrl: './menu.html',
  styleUrls: [
    './menu.css',
    './autres-jeux.css',
    './autocollant.css',
    './bloque.css',
    './classes.css',
    './grandes-cases.css',
    './nombre-de-jeux.css',
    './avec-chateau.css',
  ],
})
export class Menu {
  private readonly suivi = inject(Suivi);
  private readonly profils = inject(Profils);

  /** L'enfant qui joue. Il peut laisser sa place s'il n'est pas seul. */
  protected readonly profil = this.profils.actif()!;
  protected readonly nom = nomAffiche(this.profil, this.profils.joueurs());
  protected readonly plusieurs = this.profils.joueurs().length > 1;

  private readonly adaptes = JEUX.filter((j) => convient(j.exercice, this.profil.classe));
  /** Sans classe choisie, tous les jeux, de la petite section au CP. */
  protected readonly toutesClasses = this.profil.classe ? [] : parClasse(JEUX);
  /** Avec une classe, ses jeux par matière. */
  protected readonly sections = [
    {
      titre: '📖 Langage et lecture',
      jeux: this.adaptes.filter((j) => j.exercice.categorie === 'lecture'),
    },
    {
      titre: '🔢 Mathématiques',
      jeux: this.adaptes.filter((j) => j.exercice.categorie === 'maths'),
    },
  ];
  /** Les plus jeunes ont peu de jeux, et reconnaissent les images : elles prennent la place. */
  protected readonly grandes = ['PS', 'MS'].includes(this.profil.classe ?? '');
  /** Les jeux des classes voisines, pour réviser ou prendre de l'avance. */
  protected readonly autres = parClasse(
    JEUX.filter(
      (j) =>
        !this.adaptes.includes(j) &&
        !!this.profil.classe &&
        estVoisin(j.exercice, this.profil.classe),
    ),
  );
  /** Les jeux prévus aujourd'hui par le parent. Vide s'il n'utilise pas le planning. */
  protected readonly programme = signal<JeuPrevu[]>([]);
  /** Les seuls jeux ouverts, ou null si tous le sont. Aucun ne l'est avant la fin de la lecture. */
  protected readonly ouverts = signal<ReadonlySet<string> | null>(
    this.profil.seulementPrevus ? new Set() : null,
  );
  /** L'enfant vient de terminer les jeux du jour : les autres sont sa récompense. */
  protected readonly debloque = computed(
    () => !!this.profil.seulementPrevus && this.programme().length > 0 && this.ouverts() === null,
  );
  /** Vrai un court instant, pour faire bouger les jeux qu'il reste à terminer. */
  protected readonly rappel = signal(false);

  /** L'autocollant gagné aujourd'hui avec chaque jeu : il reste collé sur sa case jusqu'à demain. */
  protected readonly autocollants = signal<ReadonlyMap<string, string>>(new Map());

  constructor() {
    this.charger().catch((erreur) => {
      console.error('Suivi illisible', erreur);
      this.ouverts.set(null); // l'enfant peut quand même jouer
    });
  }

  protected estOuvert(jeu: Jeu): boolean {
    return this.ouverts()?.has(jeu.exercice.id) ?? true;
  }

  /** Un jeu grisé a été touché. L'enfant ne sait pas forcément lire : on lui montre quoi faire. */
  protected rappeler(): void {
    this.rappel.set(true);
    setTimeout(() => this.rappel.set(false), 1000);
  }

  private async charger(): Promise<void> {
    const aujourdhui = new Date();
    const seances = await this.suivi.lireSeances(this.profil.id);
    this.autocollants.set(autocollantsDuJour(seances, aujourdhui));
    const planning = await this.suivi.lirePlanning(this.profil.id);
    const ids = planning[positionDansSemaine(aujourdhui)];
    const prevus = JEUX.filter((jeu) => ids.includes(jeu.exercice.id));
    const finis = jeuxFinisLe(seances, aujourdhui);
    this.programme.set(prevus.map((jeu) => ({ jeu, fait: finis.has(jeu.exercice.id) })));
    if (this.profil.seulementPrevus) {
      this.ouverts.set(
        jeuxOuverts(
          prevus.map((jeu) => jeu.exercice.id),
          finis,
        ),
      );
    }
  }
}
