import { Component, computed, ElementRef, inject, input, output, signal } from '@angular/core';
import { CLASSES } from '../../moteur/classe';
import { Profils } from '../../services/profils';
import { ecrireJourCourt } from '../../suivi/dates';
import { Groupe } from '../../suivi/groupe';
import {
  AVATARS,
  lireNom,
  lirePrenom,
  LONGUEUR_NOM,
  LONGUEUR_PRENOM,
  nomComplet,
  Profil,
} from '../../suivi/profil';
import { Seance } from '../../suivi/seance';
import { compter, pourcentage } from '../../suivi/statistiques';
import { NOMS_DOMAINES, NOMS_ETATS } from '../../suivi/points';
import { SaisiePrenom } from '../profils/saisie-prenom';
import { IMAGES_ETATS } from './points-a-travailler';
import { bilanRecent, SuiviAffiche } from './suivi-affiche';

const NOMS_COURTS = { lecture: 'Lecture', maths: 'Maths' };

/** La liste des enfants, avec un aperçu de chacun : de quoi suivre toute une classe. */
@Component({
  selector: 'app-gestion-enfants',
  imports: [SaisiePrenom],
  templateUrl: './gestion-enfants.html',
  styleUrls: ['./onglet.css', './gestion-enfants.css', './etats.css'],
})
export class GestionEnfants {
  protected readonly profils = inject(Profils);
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Le groupe affiché, s'il y en a un. */
  readonly groupe = input<Groupe>();
  /** Les parties de tous les enfants. */
  readonly seances = input.required<readonly Seance[]>();
  /** L'enfant dont on veut voir les résultats. */
  private readonly affiche = inject(SuiviAffiche);
  readonly choisi = output<Profil>();
  /** Un enfant a été ajouté, modifié ou supprimé. */
  readonly change = output();

  protected readonly classes = CLASSES;
  protected readonly avatars = AVATARS;
  protected readonly longueurPrenom = LONGUEUR_PRENOM;
  protected readonly longueurNom = LONGUEUR_NOM;
  protected readonly nomComplet = nomComplet;
  protected readonly etats = (['a-travailler', 'en-progres', 'a-l-aise', 'inconnu'] as const).map(
    (etat) => ({
      etat,
      texte: `${IMAGES_ETATS[etat]} ${NOMS_ETATS[etat]}`,
    }),
  );
  /** L'enfant en cours de modification. */
  protected readonly edition = signal<Profil | null>(null);
  protected readonly aConfirmer = signal(false);
  protected readonly message = signal('');

  protected readonly enfants = computed(() =>
    this.profils.enfantsDe(this.groupe()).map((profil) => {
      const seances = this.seances().filter((s) => s.profil === profil.id);
      const derniere = seances.at(-1);
      return {
        profil,
        nom: nomComplet(profil),
        parties: seances.length,
        domaines: bilanRecent(seances, this.affiche.seuils(), profil.classe).map(
          ({ categorie, etat }) => ({
            etat,
            texte: `${IMAGES_ETATS[etat]} ${NOMS_COURTS[categorie]}`,
            titre: `${NOMS_DOMAINES[categorie]} : ${NOMS_ETATS[etat]}`,
          }),
        ),
        reussite: pourcentage(compter(seances)),
        derniere: derniere && ecrireJourCourt(new Date(derniere.debut)),
      };
    }),
  );
  protected readonly partiesPerdues = computed(
    () => this.enfants().find((e) => e.profil.id === this.edition()?.id)?.parties ?? 0,
  );

  /** Les émoticônes des autres enfants du groupe : on peut les reprendre, mais on est prévenu. */
  protected readonly dejaPris = computed(
    () =>
      new Map(
        this.enfants()
          .filter((e) => e.profil.id !== this.edition()?.id)
          .map((e) => [e.profil.emoji, e.nom]),
      ),
  );

  protected modifier(profil: Profil | null): void {
    this.edition.set(profil);
    this.aConfirmer.set(false);
    this.message.set('');
    // La fiche remplace une liste parfois longue : on revient en haut
    const panneau = this.hote.nativeElement.closest('.panneau');
    if (panneau) panneau.scrollTop = 0;
  }

  protected changerAvatar(emoji: string): void {
    this.edition.update((profil) => profil && { ...profil, emoji });
  }

  protected changerGroupe(groupe: string): void {
    this.edition.update((profil) => profil && { ...profil, groupe });
  }

  protected changerClasse(id: string): void {
    const classe = CLASSES.find((c) => c.id === id)?.id;
    this.edition.update((profil) => profil && { ...profil, classe });
  }

  protected async enregistrer(
    evenement: Event,
    prenomSaisi: string,
    nomSaisi: string,
  ): Promise<void> {
    evenement.preventDefault();
    const prenom = lirePrenom(prenomSaisi);
    if (!prenom) {
      this.message.set('Écris un prénom, avec seulement des lettres.');
      return;
    }
    const nom = lireNom(nomSaisi);
    if (nom === null) {
      this.message.set('Écris le nom avec seulement des lettres, ou laisse la case vide.');
      return;
    }
    await this.tenter(async () => {
      await this.profils.modifier({ ...this.edition()!, prenom, nom });
      this.change.emit();
    });
  }

  protected async supprimer(): Promise<void> {
    const profil = this.edition()!;
    await this.tenter(async () => {
      await this.profils.supprimer(profil.id);
      this.change.emit();
    });
  }

  private async tenter(action: () => Promise<void>): Promise<void> {
    try {
      await action();
      this.modifier(null);
    } catch (erreur) {
      console.error(erreur);
      this.message.set("Le changement n'a pas pu être enregistré sur cet appareil.");
    }
  }
}
