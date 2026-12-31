import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Point, Trait } from '../donnees/traces';
import { avancer, peutCommencer, QuestionTracer, ReponseTracer } from '../exercices/tracer';
import { Bip } from '../services/bip';
import { injecterPartie } from '../services/partie-en-cours';

/** Distance entre deux vérifications : une souris rapide ne signale que quelques positions. */
const PAS_VERIFICATION = 2;

const enTexte = (points: readonly Point[]): string =>
  points.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/** Les « pointer events » du navigateur couvrent la souris, le doigt et le stylet. */
@Component({
  selector: 'app-vue-tracer',
  host: { class: 'a-l-echelle' },
  styleUrl: './vue-tracer.css',
  template: `
    <svg
      #feuille
      viewBox="0 0 100 100"
      role="img"
      [attr.aria-label]="'Modèle de la lettre ' + question.lettre"
      [class.bon]="partie.trouvee()"
      (pointerdown)="poser($event)"
      (pointermove)="bouger($event)"
      (pointerup)="lever()"
      (pointercancel)="lever()"
    >
      @for (modele of modeles; track $index) {
        <polyline class="chemin" [class.actif]="$index === numero()" [attr.points]="modele" />
      }
      @for (dessin of dessins(); track $index) {
        <polyline class="crayon" [attr.points]="dessin" />
      }
      @if (partie.etape() && modeles[numero()]) {
        <circle class="guide" r="4">
          <animateMotion dur="3s" repeatCount="indefinite" [attr.path]="'M ' + modeles[numero()]" />
        </circle>
      }
      @if (depart(); as depart) {
        <path
          class="fleche"
          d="M -3 -4 L 3 0 L -3 4"
          [attr.transform]="
            'translate(' + depart.versX + ' ' + depart.versY + ') rotate(' + depart.angle + ')'
          "
        />
        <circle class="depart" r="5" [attr.cx]="depart.x" [attr.cy]="depart.y" />
        <text [attr.x]="depart.x" [attr.y]="depart.y">{{ numero() + 1 }}</text>
      }
    </svg>
  `,
})
export class VueTracer {
  private readonly bip = inject(Bip);
  private readonly feuille = viewChild.required<ElementRef<SVGSVGElement>>('feuille');
  protected readonly partie = injecterPartie<QuestionTracer, ReponseTracer>();
  protected readonly question = this.partie.question();
  protected readonly modeles = this.question.traits.map(enTexte);

  /** Le trait à faire, et les points de son modèle déjà parcourus. */
  protected readonly numero = signal(0);
  private readonly atteints = signal(0);
  /** Ce que l'enfant a dessiné : les traits finis, puis les morceaux du trait en cours. */
  private readonly finis = signal<readonly Point[][]>([]);
  private readonly morceaux = signal<readonly Point[][]>([]);
  protected readonly dessins = computed(() => [...this.finis(), ...this.morceaux()].map(enTexte));
  private crayonPose = false;

  /** Le point vert, et une flèche un peu plus loin qui montre le sens. */
  protected readonly depart = computed(() => {
    const trait: Trait | undefined = this.question.traits[this.numero()];
    if (!trait) return null;
    const position = Math.min(Math.max(this.atteints() - 1, 0), trait.length - 2);
    const vers = Math.min(position + 3, trait.length - 1);
    const avant = trait[vers - 1];
    const { x, y } = trait[position];
    return {
      x,
      y,
      versX: trait[vers].x,
      versY: trait[vers].y,
      angle: (Math.atan2(trait[vers].y - avant.y, trait[vers].x - avant.x) * 180) / Math.PI,
    };
  });

  protected poser(evenement: PointerEvent): void {
    if (this.partie.trouvee() || !evenement.isPrimary) return;
    const crayon = this.position(evenement);
    const { traits, tolerance } = this.question;
    if (!peutCommencer(traits[this.numero()], this.atteints(), crayon, tolerance)) return;
    // Le trait continue même si la souris sort un instant de la feuille
    this.feuille().nativeElement.setPointerCapture(evenement.pointerId);
    this.crayonPose = true;
    this.partie.effacerIndice();
    this.morceaux.update((morceaux) => [...morceaux, [crayon]]);
    this.verifier(crayon);
  }

  protected bouger(evenement: PointerEvent): void {
    if (!this.crayonPose || !evenement.isPrimary) return;
    const arrivee = this.position(evenement);
    const depart = this.morceaux().at(-1)!.at(-1)!;
    const etapes = Math.ceil(
      Math.hypot(arrivee.x - depart.x, arrivee.y - depart.y) / PAS_VERIFICATION,
    );
    for (let i = 1; i <= etapes && this.crayonPose; i++) {
      const crayon = {
        x: depart.x + ((arrivee.x - depart.x) * i) / etapes,
        y: depart.y + ((arrivee.y - depart.y) * i) / etapes,
      };
      this.morceaux.update((morceaux) => [...morceaux.slice(0, -1), [...morceaux.at(-1)!, crayon]]);
      this.verifier(crayon);
    }
  }

  /** L'enfant peut lever le crayon : il reprendra au point vert, là où il s'est arrêté. */
  protected lever(): void {
    this.crayonPose = false;
  }

  private verifier(crayon: Point): void {
    const { traits, tolerance } = this.question;
    const trait = traits[this.numero()];
    const { atteints, sorti } = avancer(trait, this.atteints(), crayon, tolerance);
    if (atteints === trait.length) {
      this.finirTrait();
    } else if (sorti) {
      this.recommencerTrait();
      this.partie.repondre('sorti');
    } else {
      this.atteints.set(atteints);
    }
  }

  private finirTrait(): void {
    // Le trait est accepté un peu avant le bout : on le prolonge pour que la lettre soit complète
    const morceaux = this.morceaux();
    const bout = this.question.traits[this.numero()].at(-1)!;
    this.finis.update((finis) => [...finis, ...morceaux.slice(0, -1), [...morceaux.at(-1)!, bout]]);
    this.recommencerTrait();
    this.numero.update((numero) => numero + 1);
    this.bip.jouer(500 + this.numero() * 80);
    if (this.numero() === this.question.traits.length) this.partie.repondre('fini');
  }

  private recommencerTrait(): void {
    this.crayonPose = false;
    this.morceaux.set([]);
    this.atteints.set(0);
  }

  /** Convertit la position à l'écran vers le carré de 100 sur 100. */
  private position(evenement: PointerEvent): Point {
    const cadre = this.feuille().nativeElement.getBoundingClientRect();
    return {
      x: ((evenement.clientX - cadre.left) / cadre.width) * 100,
      y: ((evenement.clientY - cadre.top) / cadre.height) * 100,
    };
  }
}
