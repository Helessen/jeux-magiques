import { Component, computed, inject, input, model, output, signal } from '@angular/core';
import { Profils } from '../../services/profils';
import { Sauvegardes } from '../../services/sauvegardes';
import { ErreurSauvegarde, LONGUEUR_MOT_DE_PASSE } from '../../suivi/coffre';
import { ecrireDate, ecrireHeure } from '../../suivi/dates';
import { Groupe } from '../../suivi/groupe';
import { nomComplet } from '../../suivi/profil';
import { groupeCorrespondant, homonymes, Sauvegarde } from '../../suivi/sauvegarde';

export const compter = (nombre: number, mot: string): string =>
  `${nombre} ${mot}${nombre > 1 ? 's' : ''}`;

/** Séparé pour être remplacé dans les tests. */
export const telecharger = (contenu: string, nom: string): void => {
  const adresse = URL.createObjectURL(new Blob([contenu], { type: 'application/json' }));
  const lien = document.createElement('a');
  lien.href = adresse;
  lien.download = nom;
  lien.click();
  // Le navigateur a besoin d'un moment pour commencer à lire le fichier
  setTimeout(() => URL.revokeObjectURL(adresse), 60_000);
};

/** Sans le nom de l'enfant : le nom d'un fichier se lit sans mot de passe. */
export const nommerFichier = (date: Date, debut = 'jeux-magiques'): string => {
  const [jour, heure] = [date.toLocaleDateString('sv'), date.toLocaleTimeString('sv')];
  return `${debut}-${jour}-${heure.replaceAll(':', '-')}.json`;
};

/** Emporte les enfants vers un autre appareil, ou les reprend depuis un fichier. */
@Component({
  selector: 'app-sauvegarde-donnees',
  templateUrl: './sauvegarde-donnees.html',
  styleUrls: ['./onglet.css', './gestion-enfants.css', './donnees.css'],
})
export class SauvegardeDonnees {
  private readonly sauvegardes = inject(Sauvegardes);
  private readonly profils = inject(Profils);

  /** Le groupe affiché, s'il y en a un. */
  readonly groupe = input<Groupe>();
  /** Le formulaire ouvert, ou null si seuls les boutons sont visibles. */
  readonly ouvert = model<'exporter' | 'importer' | null>(null);
  /** Des enfants ont été ajoutés : le groupe à afficher, s'il y en a un. */
  readonly importe = output<Groupe | undefined>();

  protected readonly longueur = LONGUEUR_MOT_DE_PASSE;
  protected readonly nomComplet = nomComplet;
  protected readonly enfants = computed(() => this.profils.enfantsDe(this.groupe()));
  protected readonly message = signal('');
  protected readonly reussi = signal(false);
  /** Le calcul de la clé prend une seconde ou deux, exprès. */
  protected readonly occupe = signal(false);

  private readonly fichier = signal<Sauvegarde | null>(null);
  /** Les enfants du fichier qui portent le même nom qu'un enfant d'ici. */
  protected readonly homonymes = computed(() => {
    const fichier = this.fichier();
    return fichier
      ? homonymes(
          fichier,
          { groupes: this.profils.groupes(), profils: this.profils.liste() },
          this.groupe(),
        )
      : new Map();
  });
  protected readonly nomsHomonymes = computed(() =>
    [...this.homonymes().values()].map(nomComplet).join(', '),
  );

  /** Ce que contient le fichier, à relire avant d'accepter. */
  protected readonly apercu = computed(() => {
    const fichier = this.fichier();
    if (!fichier) return null;
    const date = new Date(fichier.date);
    const connus = new Set(this.profils.liste().map((p) => p.id));
    const presents = fichier.enfants.filter((e) => connus.has(e.profil.id)).length;
    const destination = fichier.groupe
      ? (groupeCorrespondant(fichier, this.profils.groupes()) ?? fichier.groupe)
      : this.groupe();
    const parties = fichier.enfants.reduce((total, e) => total + e.seances.length, 0);
    return {
      noms: fichier.enfants.map((e) => nomComplet(e.profil)).join(', '),
      resume: `${compter(fichier.enfants.length, 'enfant')}, ${compter(parties, 'partie')}`,
      date: `${ecrireDate(date)} à ${ecrireHeure(date)}`,
      groupe: destination?.nom,
      presents,
    };
  });

  protected ouvrir(formulaire: 'exporter' | 'importer' | null): void {
    this.ouvert.set(formulaire);
    this.fichier.set(null);
    this.annoncer('');
  }

  protected async exporter(
    evenement: Event,
    id: string,
    motDePasse: string,
    confirmation: string,
  ): Promise<void> {
    evenement.preventDefault();
    if (motDePasse.length < LONGUEUR_MOT_DE_PASSE) {
      this.annoncer(`Choisis un mot de passe d'au moins ${LONGUEUR_MOT_DE_PASSE} caractères.`);
      return;
    }
    if (motDePasse !== confirmation) {
      this.annoncer('Les deux mots de passe sont différents.');
      return;
    }
    const enfants = this.enfants().filter((p) => !id || p.id === id);
    await this.tenter("L'export n'a pas marché. Rien n'a changé sur cet appareil.", async () => {
      const contenu = await this.sauvegardes.exporter(
        enfants,
        id ? undefined : this.groupe(),
        motDePasse,
      );
      const nom = nommerFichier(new Date());
      telecharger(contenu, nom);
      this.ouvert.set(null);
      this.annoncer(`Fichier « ${nom} » créé, avec ${compter(enfants.length, 'enfant')}.`, true);
    });
  }

  protected async lire(
    evenement: Event,
    fichier: File | undefined,
    motDePasse: string,
  ): Promise<void> {
    evenement.preventDefault();
    if (!fichier || !motDePasse) {
      this.annoncer('Choisis le fichier, puis écris son mot de passe.');
      return;
    }
    await this.tenter("Ce fichier n'a pas pu être lu.", async () => {
      this.fichier.set(await this.sauvegardes.ouvrir(await fichier.text(), motDePasse));
    });
  }

  protected async importer(reunir: boolean): Promise<void> {
    const fichier = this.fichier()!;
    const reunis = reunir ? this.homonymes() : new Map();
    await this.tenter("L'import n'a pas marché. Rien n'a changé sur cet appareil.", async () => {
      const groupe = await this.sauvegardes.importer(fichier, this.groupe(), reunis);
      this.ouvrir(null);
      this.annoncer(`Import terminé : ${compter(fichier.enfants.length, 'enfant')}.`, true);
      this.importe.emit(groupe);
    });
  }

  private annoncer(message: string, reussi = false): void {
    this.message.set(message);
    this.reussi.set(reussi);
  }

  private async tenter(echec: string, action: () => Promise<void>): Promise<void> {
    if (this.occupe()) return;
    this.occupe.set(true);
    this.annoncer('');
    try {
      await action();
    } catch (erreur) {
      if (!(erreur instanceof ErreurSauvegarde)) console.error(erreur);
      this.annoncer(erreur instanceof ErreurSauvegarde ? erreur.message : echec);
    } finally {
      this.occupe.set(false);
    }
  }
}
