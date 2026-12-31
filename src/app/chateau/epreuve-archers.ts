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
import { BRAVOS, CE_NEST_PAS, ESSAIE_ENCORE } from '../moteur/paroles';
import { Voix } from '../services/voix';
import { animer, attendre, estCalme } from './animation';
import {
  creerManche,
  estGagnee,
  estJuste,
  Manche,
  prochaineCible,
  resultats,
  secourir,
  tirer,
} from './archers';
import { CENTRES_ARCHERS, HAUTEUR_SCENE, LARGEUR_SCENE } from './decor';
import { CONSIGNE_ARCHERS, FLECHES_EN_PLUS, REMPARTS_LIBRES } from './paroles-chateau';
import { PartieChateau } from './partie-chateau';
import { DUREE_CHUTE, DUREE_VOL, HAUT_PANNEAU, SceneArchers } from './scene-archers';

/** Trois archers, cinq flèches : chaque flèche porte une minuscule, chaque archer une majuscule. */
@Component({
  selector: 'app-epreuve-archers',
  templateUrl: './epreuve-archers.html',
  styleUrls: ['./epreuve.css', './epreuve-archers.css'],
})
export class EpreuveArchers implements OnDestroy {
  protected readonly partie = inject(PartieChateau);
  private readonly voix = inject(Voix);
  private readonly toile = viewChild.required<ElementRef<HTMLCanvasElement>>('toile');
  private readonly scene = new SceneArchers(this.partie.personnage(), estCalme());
  private fermee = false;

  protected readonly manche = signal<Manche>(creerManche(this.partie.difficulte()));
  protected readonly cible = signal(0);
  /** Vrai pendant le vol d'une flèche : un double clic n'en tire pas deux. */
  protected readonly occupe = signal(false);
  protected readonly gagnee = computed(() => estGagnee(this.manche()));
  /** Le message de victoire attend que le dernier archer soit tombé. */
  protected readonly finie = signal(false);
  protected readonly secours = signal(false);

  protected readonly panneaux = CENTRES_ARCHERS.map((centre) => ({
    gauche: (centre / LARGEUR_SCENE) * 100,
    haut: (HAUT_PANNEAU / HAUTEUR_SCENE) * 100,
  }));
  protected readonly dimensions = { largeur: LARGEUR_SCENE, hauteur: HAUTEUR_SCENE };

  constructor() {
    this.repeter();
    animer(this.toile, (ctx, maintenant) =>
      this.scene.peindre(
        ctx,
        {
          touches: this.manche().archers.map((a) => a.touche),
          cible: this.cible(),
          fleches: this.manche().fleches - (this.scene.enVol ? 1 : 0),
          gagnee: this.finie(),
        },
        maintenant,
      ),
    );
  }

  ngOnDestroy(): void {
    this.fermee = true;
    this.voix.arreter();
  }

  protected repeter(): void {
    void this.voix.dire([this.secours() ? FLECHES_EN_PLUS : CONSIGNE_ARCHERS]);
  }

  protected viser(rang: number): void {
    if (!this.occupe()) this.cible.set(rang);
  }

  /** Une lettre déjà trouvée, ou déjà essayée sur cet archer, ne sert plus. */
  protected inutile(minuscule: string): boolean {
    const { archers } = this.manche();
    return (
      archers.some((a) => a.touche && a.lettre.toLowerCase() === minuscule) ||
      !!archers[this.cible()]?.essais.includes(minuscule)
    );
  }

  protected async tirer(minuscule: string): Promise<void> {
    if (this.occupe() || this.gagnee()) return;
    this.occupe.set(true);
    const [scene, cible] = [this.scene, this.cible()];
    const juste = estJuste(this.manche(), cible, minuscule);
    this.voix.arreter();
    scene.lancer(cible, juste, performance.now());
    await attendre(DUREE_VOL);
    if (this.fermee) return;
    scene.arriver(performance.now());
    this.manche.update((manche) => tirer(manche, cible, minuscule));
    const lettre = paroleLettre(minuscule.toUpperCase());
    const bravo = this.gagnee() ? REMPARTS_LIBRES : BRAVOS[cible];
    const paroles = juste ? [bravo] : [CE_NEST_PAS, lettre, ESSAIE_ENCORE];
    await Promise.all([this.voix.dire(paroles), attendre(DUREE_CHUTE)]);
    if (this.fermee) return;
    if (this.gagnee()) {
      this.partie.noter('archers', resultats(this.manche()));
      this.finie.set(true);
      await attendre(1300);
      if (!this.fermee) this.partie.suivante();
      return;
    }
    this.suite();
    this.occupe.set(false);
  }

  private suite(): void {
    if (this.manche().fleches === 0) {
      this.manche.update(secourir);
      this.secours.set(true);
      this.repeter();
    }
    if (this.manche().archers[this.cible()].touche) this.cible.set(prochaineCible(this.manche()));
  }
}
