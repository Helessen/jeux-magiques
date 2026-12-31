import { Component, computed, inject, output, signal } from '@angular/core';
import { Enregistrements } from '../../services/enregistrements';
import { Voix } from '../../services/voix';
import { ErreurSauvegarde } from '../../suivi/coffre';
import { ecrireDate, ecrireHeure } from '../../suivi/dates';
import { comparerVoix, ecrireVoix, lireVoix, VoixSauvegardee } from '../../suivi/sauvegarde-voix';
import { compter, nommerFichier, telecharger } from './sauvegarde-donnees';

/** Ce que contient le fichier choisi, comparé à ce qui est enregistré ici. */
interface Apercu extends VoixSauvegardee {
  nouvelles: string[];
  differentes: string[];
}

/** Garde la voix du micro dans un fichier, et la remet ici ou sur un autre appareil. */
@Component({
  selector: 'app-sauvegarde-voix',
  templateUrl: './sauvegarde-voix.html',
  styleUrls: ['./onglet.css', './gestion-enfants.css', './donnees.css'],
})
export class SauvegardeVoix {
  private readonly enregistrements = inject(Enregistrements);
  private readonly voix = inject(Voix);

  /** Des phrases ont été ajoutées ou remplacées. */
  readonly remise = output<void>();

  protected readonly compter = compter;
  protected readonly choixOuvert = signal(false);
  protected readonly occupe = signal(false);
  protected readonly message = signal('');
  protected readonly reussi = signal(false);
  protected readonly apercu = signal<Apercu | null>(null);
  /** L'adulte accepte de perdre ses phrases d'ici qui sont aussi dans le fichier. */
  protected readonly remplacer = signal(false);
  protected readonly date = computed(() => {
    const date = new Date(this.apercu()?.date ?? 0);
    return `${ecrireDate(date)} à ${ecrireHeure(date)}`;
  });

  protected ouvrir(choix: boolean): void {
    this.choixOuvert.set(choix);
    this.apercu.set(null);
    this.annoncer('');
  }

  protected async sauvegarder(): Promise<void> {
    await this.tenter("La sauvegarde n'a pas marché. Ta voix est toujours ici.", async () => {
      const sons = await this.enregistrements.lireTout();
      if (sons.size === 0) {
        this.annoncer("Il n'y a encore aucune phrase enregistrée au micro dans ce navigateur.");
        return;
      }
      const maintenant = new Date();
      const nom = nommerFichier(maintenant, 'jeux-magiques-voix');
      telecharger(ecrireVoix({ date: maintenant.getTime(), sons }), nom);
      this.annoncer(
        `Fichier « ${nom} » créé, avec ${compter(sons.size, 'phrase')}. Il est dans tes téléchargements : copie-le aussi ailleurs, par exemple sur une clé USB.`,
        true,
      );
    });
  }

  protected async lire(fichier: File | undefined): Promise<void> {
    this.apercu.set(null);
    this.remplacer.set(false);
    if (!fichier) return;
    await this.tenter("Ce fichier n'a pas pu être lu.", async () => {
      const lue = lireVoix(await fichier.text());
      const comparaison = comparerVoix(lue.sons, await this.enregistrements.lireTout());
      this.apercu.set({ ...lue, ...comparaison });
    });
  }

  protected async remettre({ sons, differentes }: Apercu): Promise<void> {
    await this.tenter("La remise n'a pas marché. Rien n'a changé sur cet appareil.", async () => {
      const ecrites = await this.enregistrements.ajouter(
        sons,
        new Set(this.remplacer() ? differentes : []),
      );
      // Les jeux avaient pu noter que ces phrases n'avaient pas d'enregistrement
      await this.voix.chercherEnregistrements([...sons.keys()]);
      this.ouvrir(false);
      this.annoncer(`C'est fait : ${compter(ecrites, 'phrase')} avec ta voix.`, true);
      this.remise.emit();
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
