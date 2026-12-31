import { Component, inject, signal } from '@angular/core';
import { Boite, direLeSon, direLImage, QuestionLettreSon } from '../exercices/lettre-son';
import { Bip } from '../services/bip';
import { injecterPartie } from '../services/partie-en-cours';

/** En dessous, l'enfant a seulement touché l'image, même si son doigt a un peu bougé. */
const GLISSEMENT_MIN = 12;

/** Une image à ranger : la faire glisser dans une boîte, ou toucher la boîte. */
@Component({
  selector: 'app-vue-boites',
  host: { class: 'a-l-echelle', '[style.--nb]': 'question.boites.length' },
  styleUrl: './vue-boites.css',
  template: `
    <div class="depart">
      @if (!partie.pret()) {
        <span class="a-ranger verrou" role="img" aria-label="Image cachée">🔒</span>
      } @else if (partie.trouvee()) {
        <span class="place-vide"></span>
      } @else {
        <button
          class="a-ranger"
          [attr.aria-label]="'Écouter le mot : ' + question.image.nom"
          [class.glisse]="glisse()"
          [style.translate]="decalage()"
          (pointerdown)="prendre($event)"
          (pointermove)="deplacer($event)"
          (pointerup)="lacher($event)"
          (pointercancel)="reposer()"
          (click)="ecouterImage()"
        >
          {{ question.image.emoji }}
        </button>
      }
      @if (partie.pret() && !question.avecLettres) {
        <span class="mot"
          ><span class="premiere">{{ mot[0] }}</span
          >{{ mot.slice(1) }}</span
        >
      }
    </div>
    <div class="boites">
      @for (boite of question.boites; track boite) {
        @let bonne = partie.trouvee() && boite === choisie();
        @let refusee = partie.mauvaisesReponses().includes(boite);
        <div class="colonne" [class.eclaire]="partie.etape()?.cible === boite">
          @if (!question.avecLettres) {
            <button
              class="haut-parleur"
              [attr.aria-label]="'Écouter le son de la boîte ' + ($index + 1)"
              [class.a-ecouter]="!partie.pret() && !ecoutees().includes(boite)"
              [class.actif]="enEcoute() === boite"
              (click)="ecouterBoite(boite)"
            >
              🔊
            </button>
          }
          <button
            class="boite"
            [attr.data-boite]="$index"
            [attr.aria-label]="
              (partie.pret() ? 'Ranger dans la boîte ' : 'Écouter la boîte ') + ($index + 1)
            "
            [class.bon]="bonne"
            [class.faux]="refusee"
            [disabled]="refusee"
            (click)="partie.pret() ? ranger(boite) : ecouterBoite(boite)"
          >
            <span class="etiquette">
              @if (question.avecLettres || boite.remplie || (bonne && question.finitLaBoite)) {
                <span class="lettre">{{ boite.lettre }}</span>
              }
            </span>
            <span class="contenu">
              @for (mot of boite.images; track mot) {
                <span>{{ mot.emoji }}</span>
              }
              @if (bonne) {
                <span>{{ question.image.emoji }}</span>
              }
            </span>
          </button>
        </div>
      }
    </div>
  `,
})
export class VueBoites {
  private readonly bip = inject(Bip);
  protected readonly partie = injecterPartie<QuestionLettreSon, Boite>();
  protected readonly question = this.partie.question();
  /** En capitales, comme la lettre que l'enfant découvrira sur la boîte. */
  protected readonly mot = this.question.image.mot.toUpperCase();
  /** Les boîtes écoutées jusqu'au bout. L'image se débloque quand elles y sont toutes. */
  protected readonly ecoutees = signal<readonly Boite[]>([]);
  protected readonly enEcoute = signal<Boite | null>(null);
  /** La boîte que l'enfant vient de choisir. */
  protected readonly choisie = signal<Boite | null>(null);
  protected readonly glisse = signal(false);
  protected readonly decalage = signal<string | null>(null);
  private numeroEcoute = 0;
  private depart: { x: number; y: number } | null = null;
  /** Le navigateur envoie aussi un « click » à la fin d'un glissement : il ne faut pas en tenir compte. */
  private vientDeGlisser = false;

  protected ecouterImage(): void {
    if (this.vientDeGlisser) this.vientDeGlisser = false;
    else void this.partie.ecouter(direLImage(this.question));
  }

  protected async ecouterBoite(boite: Boite): Promise<void> {
    if (this.partie.trouvee()) return;
    const numero = ++this.numeroEcoute;
    this.enEcoute.set(boite);
    const jusquAuBout = await this.partie.ecouter(direLeSon(boite));
    if (numero === this.numeroEcoute) this.enEcoute.set(null);
    if (!jusquAuBout || this.partie.pret()) return; // l'enfant a touché autre chose : cette boîte reste à écouter
    this.ecoutees.update((boites) => [...new Set([...boites, boite])]);
    if (this.ecoutees().length === this.question.boites.length) this.partie.finirPreparation();
  }

  protected ranger(boite: Boite): void {
    if (this.partie.trouvee()) return;
    this.choisie.set(boite);
    if (this.partie.repondre(boite)?.juste) this.bip.jouer(900);
  }

  protected prendre(evenement: PointerEvent): void {
    this.vientDeGlisser = false;
    this.depart = { x: evenement.clientX, y: evenement.clientY };
    // L'image suit le doigt, même s'il va plus vite qu'elle
    (evenement.currentTarget as Element).setPointerCapture(evenement.pointerId);
  }

  protected deplacer({ clientX, clientY }: PointerEvent): void {
    if (!this.depart) return;
    const [x, y] = [clientX - this.depart.x, clientY - this.depart.y];
    if (!this.glisse() && Math.hypot(x, y) < GLISSEMENT_MIN) return;
    this.glisse.set(true);
    this.decalage.set(`${x}px ${y}px`);
  }

  protected lacher({ clientX, clientY }: PointerEvent): void {
    this.vientDeGlisser = this.glisse();
    this.reposer();
    if (!this.vientDeGlisser) return;
    const dessous = document
      .elementsFromPoint(clientX, clientY)
      .map((element) => element.closest<HTMLButtonElement>('[data-boite]'))
      .find((bouton) => bouton && !bouton.disabled);
    if (dessous) this.ranger(this.question.boites[Number(dessous.dataset['boite'])]);
  }

  /** L'image revient à sa place. */
  protected reposer(): void {
    this.depart = null;
    this.glisse.set(false);
    this.decalage.set(null);
  }
}
