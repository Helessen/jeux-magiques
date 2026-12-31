import {
  Component,
  computed,
  ElementRef,
  inject,
  OnDestroy,
  signal,
  viewChild,
} from '@angular/core';
import { paroleMot } from '../donnees/mots';
import { SYLLABES } from '../exercices/syllabes';
import { BRAVOS } from '../moteur/paroles';
import { Voix } from '../services/voix';
import { animer, attendre, estCalme } from './animation';
import { HAUTEUR_SCENE, LARGEUR_SCENE } from './decor';
import {
  COUPS_MAX,
  creerAssaut,
  estBonCompte,
  effacer,
  estOuverte,
  frapper,
  resultatsHerse,
  valider,
} from './herse';
import { CONSIGNE_HERSE, HERSE_OUVERTE } from './paroles-chateau';
import { PartieChateau } from './partie-chateau';
import { DUREE_IMAGE_BELIER, SceneHerse } from './scene-herse';

/** Jeu 3 : un coup de bélier par syllabe. Trois mots, et la herse cède. */
@Component({
  selector: 'app-epreuve-herse',
  templateUrl: './epreuve-herse.html',
  styleUrls: ['./epreuve.css', './epreuve-herse.css'],
})
export class EpreuveHerse implements OnDestroy {
  protected readonly partie = inject(PartieChateau);
  private readonly voix = inject(Voix);
  private readonly toile = viewChild.required<ElementRef<HTMLCanvasElement>>('toile');
  private readonly scene = new SceneHerse(this.partie.personnage(), estCalme());
  private fermee = false;

  protected readonly assaut = signal(creerAssaut(this.partie.difficulte()));
  protected readonly essai = computed(() => this.assaut().essais[this.assaut().rang]);
  protected readonly ouverte = computed(() => estOuverte(this.assaut()));
  protected readonly occupe = signal(false);
  /** Un rond par coup donné. Avec l'aide, les ronds à remplir se voient d'avance. */
  protected readonly ronds = computed(() => {
    const { coups } = this.assaut();
    const nombre = this.essai()?.aide ? Math.max(coups, this.essai().syllabes) : coups;
    return Array.from({ length: nombre }, (_, i) => i < coups);
  });
  protected readonly dimensions = { largeur: LARGEUR_SCENE, hauteur: HAUTEUR_SCENE };

  constructor() {
    this.repeter();
    animer(this.toile, (ctx, maintenant) =>
      this.scene.peindre(ctx, this.assaut().rang, maintenant),
    );
  }

  ngOnDestroy(): void {
    this.fermee = true;
    this.voix.arreter();
  }

  protected repeter(): void {
    void this.voix.dire(
      this.ouverte() ? [HERSE_OUVERTE] : [CONSIGNE_HERSE, paroleMot(this.essai().mot)],
    );
  }

  protected redireMot(): void {
    if (!this.occupe()) void this.voix.dire([paroleMot(this.essai().mot)]);
  }

  /** Sans attendre la fin du coup précédent : l'enfant garde son rythme, comme sur un tambour. */
  protected frapper(): void {
    if (this.occupe() || this.ouverte() || this.assaut().coups === COUPS_MAX) return;
    this.voix.arreter();
    this.scene.frapper(performance.now());
    this.assaut.update(frapper);
  }

  /** Un coup de trop : l'enfant repart de zéro, sans que ce soit une erreur. */
  protected effacer(): void {
    if (this.occupe()) return;
    this.assaut.update(effacer);
    void this.voix.dire([paroleMot(this.essai().mot)]);
  }

  protected async valider(): Promise<void> {
    if (this.occupe() || this.assaut().coups === 0) return;
    this.occupe.set(true);
    const { mot, syllabes } = this.essai();
    const { coups } = this.assaut();
    // Les phrases du tambour des syllabes, déjà enregistrées par le parent
    const { paroles } = SYLLABES.corriger({ mot, syllabes }, coups);
    if (estBonCompte(this.assaut())) {
      // Un dernier grand coup casse des barreaux, juste à l'impact
      this.scene.frapper(performance.now(), true);
      await attendre(DUREE_IMAGE_BELIER * 2);
      if (this.fermee) return;
      this.assaut.update(valider);
      const { rang } = this.assaut();
      const bravo = this.ouverte() ? HERSE_OUVERTE : BRAVOS[rang % BRAVOS.length];
      await Promise.all([this.voix.dire([bravo]), attendre(700)]);
      if (this.fermee) return;
      if (this.ouverte()) {
        this.partie.noter('herse', resultatsHerse(this.assaut()));
        await attendre(1000);
        if (!this.fermee) this.partie.suivante();
        return;
      }
      void this.voix.dire([paroleMot(this.essai().mot)]);
    } else {
      this.assaut.update(valider);
      await this.voix.dire(paroles);
      if (this.fermee) return;
      if (this.essai().aide) {
        void this.voix.dire(SYLLABES.indice!({ mot, syllabes }, []).etapes[0].paroles);
      }
    }
    this.occupe.set(false);
  }
}
