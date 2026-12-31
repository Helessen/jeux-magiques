import { Component, computed, inject, OnDestroy, signal } from '@angular/core';
import { JEUX } from '../../catalogue';
import { PAROLES_CHATEAU } from '../../chateau/paroles-chateau';
import { Parole } from '../../moteur/exercice';
import { PAROLES_COMMUNES } from '../../moteur/paroles';
import { Micro } from '../../services/micro';
import { Profils } from '../../services/profils';
import { contientPrenom, Source, Voix } from '../../services/voix';
import { grouperParoles } from './enregistrements';
import { SauvegardeVoix } from './sauvegarde-voix';

/** Une phrase est courte : au-delà, le parent a sans doute oublié d'arrêter. */
const DUREE_MAX = 20_000;

const expliquer = (erreur: unknown): string => {
  switch (erreur instanceof Error || erreur instanceof DOMException ? erreur.name : '') {
    case 'NotAllowedError':
      return "Le navigateur n'a pas le droit d'utiliser le micro. Clique sur l'icône à gauche de l'adresse de la page pour l'autoriser.";
    case 'NotFoundError':
      return "Aucun micro n'a été trouvé. Vérifie qu'il est branché.";
    case 'NotReadableError':
      return 'Le micro est déjà utilisé par une autre application.';
    case 'QuotaExceededError':
      return "Il n'y a plus assez de place dans le navigateur.";
    default:
      return "L'enregistrement n'a pas fonctionné sur cet appareil.";
  }
};

/** Le tutoriel pour remplacer la voix de l'ordinateur, et la liste des phrases à enregistrer. */
@Component({
  selector: 'app-voix-parents',
  imports: [SauvegardeVoix],
  templateUrl: './voix-parents.html',
  styleUrls: ['./onglet.css', './voix-parents.css'],
})
export class VoixParents implements OnDestroy {
  private readonly voix = inject(Voix);
  private readonly micro = inject(Micro);
  private readonly profils = inject(Profils);
  private arretAutomatique: ReturnType<typeof setTimeout> | undefined;

  /** Ce que le parent a déjà enregistré, ou null avant la fin de la recherche. */
  protected readonly sources = signal<ReadonlyMap<string, Source> | null>(null);
  /** La clé de la phrase qui s'enregistre. */
  protected readonly enCours = signal<string | null>(null);
  /** Une information, affichée à côté de la phrase concernée. */
  protected readonly message = signal<{ cle: string; texte: string } | null>(null);

  /** Les phrases des jeux, et le prénom de chaque enfant du groupe qui joue. */
  private readonly paroles = computed(() => [
    ...PAROLES_COMMUNES,
    ...JEUX.flatMap(({ exercice }) => [
      ...exercice.paroles,
      ...this.profils.joueurs().flatMap(({ prenom }) => exercice.parolesPour?.(prenom) ?? []),
    ]),
    ...PAROLES_CHATEAU,
  ]);
  protected readonly groupes = computed(() =>
    grouperParoles(this.paroles()).map((groupe) => {
      const lignes = groupe.paroles.map((parole) => ({
        parole,
        // Une phrase peut commencer par la ponctuation qui la relie au mot précédent
        phrase: parole.texte.replace(/^[.,\s]+/, ''),
        source: this.sources()?.get(parole.cle),
      }));
      return { ...groupe, lignes, trouves: lignes.filter((l) => l.source).length };
    }),
  );
  protected readonly total = computed(() => ({
    trouves: this.sources()?.size ?? 0,
    paroles: this.groupes().reduce((somme, groupe) => somme + groupe.lignes.length, 0),
  }));

  ngOnDestroy(): void {
    clearTimeout(this.arretAutomatique);
    this.micro.annuler();
    this.voix.arreter();
  }

  /** Lancée à l'ouverture de la liste : inutile de chercher des centaines de fichiers avant. */
  protected ouvrir(evenement: Event): void {
    const { open } = evenement.target as HTMLDetailsElement;
    if (open && this.sources() === null) void this.chercher();
  }

  /** Des phrases viennent d'être reprises d'un fichier. */
  protected relire(): void {
    if (this.sources() !== null) void this.chercher();
  }

  private async chercher(): Promise<void> {
    const cles = this.groupes().flatMap((groupe) => groupe.lignes.map((l) => l.parole.cle));
    this.sources.set(await this.voix.chercherEnregistrements(cles));
  }

  protected async enregistrer(parole: Parole): Promise<void> {
    this.voix.arreter();
    this.enCours.set(parole.cle);
    this.message.set({ cle: parole.cle, texte: 'Accepte le micro si le navigateur le demande…' });
    try {
      if (!(await this.micro.demarrer())) return;
      this.message.set({ cle: parole.cle, texte: '🔴 Parle maintenant' });
      this.arretAutomatique = setTimeout(() => void this.arreter(parole), DUREE_MAX);
    } catch (erreur) {
      console.error(erreur);
      this.enCours.set(null);
      this.message.set({ cle: parole.cle, texte: expliquer(erreur) });
    }
  }

  protected async arreter({ cle, texte }: Parole): Promise<void> {
    clearTimeout(this.arretAutomatique);
    try {
      const son = await this.micro.arreter();
      if (son) {
        await this.voix.enregistrer(cle, son);
        this.changerSource(cle, 'micro');
        this.ecouter({ cle, texte });
      }
      this.message.set(
        son ? null : { cle, texte: "Je n'ai rien entendu. Rapproche-toi du micro." },
      );
    } catch (erreur) {
      console.error(erreur);
      this.message.set({ cle, texte: expliquer(erreur) });
    } finally {
      this.enCours.set(null);
    }
  }

  protected async effacer(cle: string): Promise<void> {
    this.voix.arreter();
    this.changerSource(cle, await this.voix.effacer(cle));
  }

  private changerSource(cle: string, source: Source | undefined): void {
    const sources = new Map(this.sources());
    if (source) sources.set(cle, source);
    else sources.delete(cle);
    this.sources.set(sources);
  }

  protected ecouter(parole: Parole): void {
    void this.voix.dire([parole]);
  }

  /** Copie le nom sans « .mp3 » : Windows garde l'extension quand on renomme un fichier. */
  protected readonly contientPrenom = contientPrenom;

  protected async copier(cle: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(cle);
      this.message.set({ cle, texte: 'Nom copié ✓' });
    } catch {
      this.message.set({ cle, texte: 'La copie est bloquée. Recopie le nom à la main.' });
    }
  }
}
