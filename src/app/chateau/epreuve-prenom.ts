import {
  Component,
  computed,
  ElementRef,
  inject,
  OnDestroy,
  signal,
  viewChild,
} from '@angular/core';
import { paroleLettre } from '../donnees/lettres';
import { motPrenom } from '../exercices/prenom';
import { ESSAIE_ENCORE, NON_CEST_LE } from '../moteur/paroles';
import { Voix } from '../services/voix';
import { animer, attendre, estCalme } from './animation';
import { convientIci, creerDeclaration, estFinie, poser, resultatPrenom } from './declaration';
import { HAUTEUR_SCENE, LARGEUR_SCENE } from './decor';
import { A_L_ATTAQUE, CONSIGNE_PRENOM, JE_SUIS } from './paroles-chateau';
import { PartieChateau } from './partie-chateau';
import { DUREE_IMAGE, ScenePrenom } from './scene-prenom';

/** Jeu 1 : l'enfant écrit son prénom, et son personnage déclare l'attaque. */
@Component({
  selector: 'app-epreuve-prenom',
  templateUrl: './epreuve-prenom.html',
  styleUrls: ['./epreuve.css', './epreuve-prenom.css'],
})
export class EpreuvePrenom implements OnDestroy {
  protected readonly partie = inject(PartieChateau);
  private readonly voix = inject(Voix);
  private readonly toile = viewChild.required<ElementRef<HTMLCanvasElement>>('toile');
  private readonly scene = new ScenePrenom(this.partie.personnage(), estCalme());
  private fermee = false;

  protected readonly declaration = signal(
    creerDeclaration(this.partie.prenom(), this.partie.difficulte()),
  );
  protected readonly finie = computed(() => estFinie(this.declaration()));
  /** La bulle attend que l'épée soit levée. */
  protected readonly criee = signal(false);
  /** La lettre refusée, le temps de la secouer. */
  protected readonly refusee = signal<number | null>(null);
  protected readonly cases = computed(() => {
    const { mot, ecrit, modele } = this.declaration();
    return [...mot].map((lettre, i) => ({
      lettre,
      ecrite: i < ecrit.length,
      montree: i < ecrit.length || modele,
      suivante: i === ecrit.length,
      /** Un tiret ou une espace : rien à écrire. */
      signe: !/\p{L}/u.test(lettre),
    }));
  });
  protected readonly dimensions = { largeur: LARGEUR_SCENE, hauteur: HAUTEUR_SCENE };

  constructor() {
    this.repeter();
    animer(this.toile, (ctx, maintenant) => this.scene.peindre(ctx, maintenant));
  }

  ngOnDestroy(): void {
    this.fermee = true;
    this.voix.arreter();
  }

  protected repeter(): void {
    void this.voix.dire(this.finie() ? this.cri() : [CONSIGNE_PRENOM]);
  }

  protected async toucher(rang: number): Promise<void> {
    // Un double clic rapide arrive avant que la lettre prise ne disparaisse
    if (this.finie() || this.declaration().lettres[rang].prise) return;
    const { lettre } = this.declaration().lettres[rang];
    const juste = convientIci(this.declaration(), lettre);
    this.declaration.update((d) => poser(d, rang));
    if (!juste) {
      this.refusee.set(rang);
      void this.voix.dire([NON_CEST_LE, paroleLettre(lettre), ESSAIE_ENCORE]);
      await attendre(450);
      if (this.refusee() === rang) this.refusee.set(null);
      return;
    }
    if (!this.finie()) {
      this.scene.saluer(performance.now());
      void this.voix.dire([paroleLettre(lettre)]);
      return;
    }
    this.partie.noter('prenom', resultatPrenom(this.declaration()));
    await this.voix.dire([paroleLettre(lettre)]);
    if (this.fermee) return;
    this.scene.crier(performance.now());
    await attendre(DUREE_IMAGE * 2);
    if (this.fermee) return;
    this.criee.set(true);
    await Promise.all([this.voix.dire(this.cri()), attendre(1800)]);
    if (!this.fermee) this.partie.suivante();
  }

  private cri() {
    return [JE_SUIS, motPrenom(this.partie.prenom()).parole, A_L_ATTAQUE];
  }
}
