import { Component, computed, inject } from '@angular/core';
import { Voix } from '../services/voix';
import { ImagePixels } from './image-pixels';
import { CHOISIS } from './paroles-chateau';
import { PartieChateau } from './partie-chateau';
import {
  CHEVEUX,
  COIFFURES,
  dessinerEmbleme,
  dessinerPersonnage,
  EMBLEMES,
  PEAUX,
  TENUES,
  Teinte,
  YEUX,
} from './personnage';
import { Dessin } from './pixels';

type Reglage = 'peau' | 'cheveux' | 'yeux' | 'tenue' | 'bouclier';

/** L'enfant se dessine. Tout se choisit en touchant une couleur ou une image : rien à lire. */
@Component({
  selector: 'app-creation-personnage',
  imports: [ImagePixels],
  templateUrl: './creation-personnage.html',
  styleUrl: './creation-personnage.css',
})
export class CreationPersonnage {
  protected readonly partie = inject(PartieChateau);
  private readonly voix = inject(Voix);
  protected readonly p = this.partie.personnage;
  protected readonly dessin = computed(() => dessinerPersonnage(this.p(), 'garde'));

  protected readonly couleurs: readonly { id: Reglage; nom: string; teintes: readonly Teinte[] }[] =
    [
      { id: 'peau', nom: 'Peau', teintes: PEAUX },
      { id: 'cheveux', nom: 'Couleur des cheveux', teintes: CHEVEUX },
      { id: 'yeux', nom: 'Yeux', teintes: YEUX },
      { id: 'tenue', nom: 'Tabard', teintes: TENUES },
      { id: 'bouclier', nom: 'Bouclier', teintes: TENUES },
    ];
  /** Chaque coiffure se montre sur la tête du personnage, avec ses couleurs. */
  protected readonly coiffures = computed(() =>
    COIFFURES.map(({ nom }, coiffure) => ({
      nom,
      dessin: tete(dessinerPersonnage({ ...this.p(), coiffure })),
    })),
  );
  protected readonly emblemes = EMBLEMES.map(({ nom }, i) => ({ nom, dessin: dessinerEmbleme(i) }));
  /** Le fond des emblèmes a la couleur du bouclier. */
  protected readonly couleurBouclier = computed(() => TENUES[this.p().bouclier].couleur);

  constructor() {
    this.repeter();
  }

  protected repeter(): void {
    void this.voix.dire([CHOISIS]);
  }

  protected choisir(id: Reglage, rang: number): void {
    this.partie.changer({ [id]: rang });
  }

  /** Un coup de dés, pour s'amuser ou pour partir d'une idée. */
  protected auHasard(): void {
    const rang = (liste: readonly unknown[]) => Math.floor(Math.random() * liste.length);
    this.partie.changer({
      peau: rang(PEAUX),
      coiffure: rang(COIFFURES),
      cheveux: rang(CHEVEUX),
      yeux: rang(YEUX),
      lunettes: Math.random() < 0.3,
      tenue: rang(TENUES),
      embleme: rang(EMBLEMES),
      bouclier: rang(TENUES),
    });
  }
}

/** Le haut du personnage seulement. */
const tete = ({ largeur, pixels }: Dessin): Dessin => ({
  largeur,
  hauteur: 23,
  pixels: pixels.slice(0, largeur * 23),
});
