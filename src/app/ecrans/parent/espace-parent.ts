import { Component, inject, OnDestroy, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AccesParent } from '../../services/acces-parent';
import { Groupe } from '../../suivi/groupe';
import { nomComplet, Profil } from '../../suivi/profil';
import { GestionEnfants } from './gestion-enfants';
import { GestionGroupes } from './gestion-groupes';
import { OngletActivites } from './onglet-activites';
import { OngletDonnees } from './onglet-donnees';
import { OngletNotes } from './onglet-notes';
import { OngletPlanning } from './onglet-planning';
import { OngletResultats } from './onglet-resultats';
import { SauvegardeDonnees } from './sauvegarde-donnees';
import { SuiviAffiche } from './suivi-affiche';
import { VoixParents } from './voix-parents';

/** Ce qui concerne l'enfant choisi, puis ce qui concerne toute l'application. */
const RUBRIQUES_ENFANT = ['Résultats', 'Planning', 'Activités', 'Notes'] as const;
const RUBRIQUES_GENERALES = ['Enfants', 'Ta voix', 'Données'] as const;
type Rubrique = (typeof RUBRIQUES_ENFANT)[number] | (typeof RUBRIQUES_GENERALES)[number];

/** Le cadre de l'espace parent : choix du groupe, de l'enfant et de l'onglet. */
@Component({
  selector: 'app-espace-parent',
  imports: [
    GestionEnfants,
    GestionGroupes,
    OngletActivites,
    OngletDonnees,
    OngletNotes,
    OngletPlanning,
    OngletResultats,
    RouterLink,
    SauvegardeDonnees,
    VoixParents,
  ],
  providers: [SuiviAffiche],
  templateUrl: './espace-parent.html',
  styleUrls: ['./onglet.css', './espace-parent.css'],
})
export class EspaceParent implements OnDestroy {
  private readonly acces = inject(AccesParent);
  protected readonly affiche = inject(SuiviAffiche);

  protected readonly groupes = this.affiche.groupes;
  protected readonly groupe = this.affiche.groupe;
  protected readonly enfants = this.affiche.enfants;
  protected readonly enfant = this.affiche.enfant;

  protected readonly nomComplet = nomComplet;
  protected readonly rubriquesEnfant = RUBRIQUES_ENFANT;
  protected readonly rubriquesGenerales = RUBRIQUES_GENERALES;
  protected readonly onglet = signal<Rubrique>('Résultats');

  /** Le formulaire d'export ou d'import prend la place de la liste des enfants. */
  protected readonly sauvegarde = signal<'exporter' | 'importer' | null>(null);

  constructor() {
    void this.affiche.charger();
  }

  /** L'espace se referme dès qu'on le quitte : il faudra refaire une multiplication. */
  ngOnDestroy(): void {
    this.acces.fermer();
  }

  protected apresImport(groupe: Groupe | undefined): void {
    if (groupe) this.affiche.choisirGroupe(groupe.id);
    void this.affiche.charger();
  }

  protected voirProposition(): void {
    this.affiche.propositionDemandee.set(true);
    this.onglet.set('Planning');
  }

  protected voirResultats({ id }: Profil): void {
    this.affiche.choisirEnfant(id);
    this.onglet.set('Résultats');
  }
}
