import { Component, computed, inject, output, signal } from '@angular/core';
import { nomDuJeu } from '../../catalogue';
import { faireBilan } from '../../chateau/bilan';
import { ResultatsChateau } from '../../chateau/resultats-chateau';
import { slug } from '../../moteur/texte';
import { ecrireDuree } from '../../suivi/dates';
import { nomComplet, Profil } from '../../suivi/profil';
import { enPourcentage } from '../../suivi/seuils';
import {
  compter,
  compterParJeu,
  pourcentage,
  taux,
  trouverDifficultes,
} from '../../suivi/statistiques';
import { compterTemps } from '../../suivi/temps';
import { AnnonceReperes } from './annonce-reperes';
import { GraphiqueTemps } from './graphique-temps';
import { OngletCalendrier } from './onglet-calendrier';
import { PointsATravailler } from './points-a-travailler';
import { PERIODES, SuiviAffiche } from './suivi-affiche';

const DIFFICULTES_AFFICHEES = 8;

/** Les chiffres d'une période, ce qui reste difficile, et l'export en PDF. */
@Component({
  selector: 'app-onglet-resultats',
  imports: [AnnonceReperes, GraphiqueTemps, OngletCalendrier, PointsATravailler, ResultatsChateau],
  templateUrl: './onglet-resultats.html',
  styleUrls: ['./onglet.css', './onglet-resultats.css'],
})
export class OngletResultats {
  private readonly affiche = inject(SuiviAffiche);

  /** Le parent veut voir le planning proposé : l'espace parent change d'onglet. */
  readonly planningDemande = output();

  /** Le parent veut voir l'activité conseillée. */
  readonly activiteDemandee = output();

  protected readonly enfant = this.affiche.enfant;
  protected readonly nom = computed(() => this.enfant() && nomComplet(this.enfant()!));
  protected readonly periodes = PERIODES;
  protected readonly periode = this.affiche.periode;
  protected readonly notes = this.affiche.notesPeriode;
  /** Décoché si le PDF est donné à quelqu'un qui n'a pas à lire les notes. */
  protected readonly avecNotes = this.affiche.avecNotes;
  protected readonly notesExportees = computed(() => (this.avecNotes() ? this.notes() : []));
  protected readonly exportEnCours = signal(false);

  protected readonly resume = computed(() => {
    const seances = this.affiche.seancesPeriode();
    const total = compter(seances);
    return {
      parties: seances.length,
      duree: ecrireDuree(total.duree),
      reussite: pourcentage(total),
    };
  });
  protected readonly temps = computed(() =>
    compterTemps(this.affiche.seancesPeriode(), this.periode()),
  );
  protected readonly jeux = computed(() =>
    compterParJeu(this.affiche.seancesPeriode()).map((jeu) => ({
      ...jeu,
      nom: nomDuJeu(jeu.exercice, jeu.mode),
      largeur: taux(jeu) * 100,
      pourcentage: pourcentage(jeu),
      duree: ecrireDuree(jeu.duree),
    })),
  );
  protected readonly seuil = computed(() => enPourcentage(this.affiche.seuils().travailler));
  protected readonly difficultes = computed(() =>
    trouverDifficultes(this.affiche.seancesPeriode(), this.affiche.seuils())
      .slice(0, DIFFICULTES_AFFICHEES)
      .map((d) => ({ ...d, nom: nomDuJeu(d.exercice, d.mode) })),
  );

  protected readonly chateau = computed(() => {
    const histoire = this.affiche.chateau();
    return histoire && faireBilan(histoire);
  });

  protected async exporter(profil: Profil): Promise<void> {
    this.exportEnCours.set(true);
    try {
      // Chargés seulement ici : l'enfant n'a pas à télécharger de quoi fabriquer un PDF
      const [{ jsPDF }, { ecrireRapport }] = await Promise.all([
        import('jspdf'),
        import('../../suivi/rapport'),
      ]);
      const pdf = new jsPDF();
      const groupe = this.affiche.groupe();
      const enfant = nomComplet(profil);
      const donnees = {
        enfant: groupe ? `${enfant} (${groupe.nom})` : enfant,
        periode: this.periode(),
        seances: this.affiche.seancesPeriode(),
        bilans: this.affiche.bilans(),
        aides: this.affiche.aides(),
        reperes: this.affiche.reperes(),
        evolution: this.affiche.evolution(),
        notes: this.notesExportees(),
        chateau: this.chateau(),
      };
      ecrireRapport(pdf, donnees, nomDuJeu);
      pdf.save(`suivi-${slug(enfant) || 'enfant'}.pdf`);
    } catch (erreur) {
      this.affiche.signaler("Le PDF n'a pas pu être créé.", erreur);
    } finally {
      this.exportEnCours.set(false);
    }
  }
}
