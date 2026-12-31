import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { Position } from '../exercices/chat';

interface Scene {
  /** Où poser le chat : son coin en haut à gauche, dans un dessin de 120 sur 120. */
  chat: [x: number, y: number];
  boite: [x: number, y: number];
  /** Le chat est dessiné avant la boîte, qui le cache en partie. */
  cache: boolean;
}

const SCENES: Record<Position, Scene> = {
  sur: { chat: [38, 4], boite: [24, 46], cache: false },
  sous: { chat: [38, 66], boite: [24, 2], cache: true },
  dans: { chat: [36, 32], boite: [24, 46], cache: true },
  devant: { chat: [30, 66], boite: [24, 22], cache: false },
  derriere: { chat: [58, 28], boite: [12, 46], cache: true },
  'a-cote': { chat: [72, 62], boite: [0, 46], cache: false },
};

/** Le chat et la boîte. La boîte a un dessus, pour que « devant » et « derrière » se voient. */
@Component({
  selector: 'app-dessin-chat',
  imports: [NgTemplateOutlet],
  template: `
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <path class="sol" d="M0 116H120" />
      @if (position() === 'dans') {
        <path class="fond" [attr.transform]="boite()" d="M0 22L14 6H66L72 22Z" />
      }
      @if (scene().cache) {
        <ng-container [ngTemplateOutlet]="chat" />
      }
      <g [attr.transform]="boite()">
        @if (position() !== 'dans') {
          <path class="dessus" d="M0 22L14 6H72V22Z" />
        } @else {
          <path class="dessus" d="M0 22L-12 32L-6 36L0 30ZM72 22L84 32L78 36L72 30Z" />
        }
        <path class="face" d="M0 22H72V70H0Z" />
        <path class="ruban" d="M30 22H42V70H30Z" />
      </g>
      @if (!scene().cache) {
        <ng-container [ngTemplateOutlet]="chat" />
      }
    </svg>
    <ng-template #chat>
      <svg:g [attr.transform]="placeDuChat()">
        <svg:path class="queue" d="M34 44Q52 46 46 26" />
        <svg:ellipse class="poil" cx="23" cy="38" rx="15" ry="13" />
        <svg:path class="poil" d="M8 14L9 0L18 6H28L37 0L38 14Q40 28 23 28Q6 28 8 14Z" />
        <svg:circle cx="17" cy="14" r="2.4" />
        <svg:circle cx="29" cy="14" r="2.4" />
        <svg:path class="museau" d="M23 18V20M18 21Q21 24 23 20Q25 24 28 21" />
      </svg:g>
    </ng-template>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }

    .sol {
      stroke: #8ce99a;
      stroke-width: 6;
    }

    .face,
    .dessus,
    .fond {
      fill: #d9a066;
      stroke: #7f5539;
      stroke-width: 2;
      stroke-linejoin: round;
    }

    .dessus {
      fill: #ecc08d;
    }

    .fond {
      fill: #9c6b3f;
    }

    .ruban {
      fill: #f1d3a8;
    }

    .poil {
      fill: #ff922b;
      stroke: #5c3310;
      stroke-width: 2;
      stroke-linejoin: round;
    }

    .queue,
    .museau {
      fill: none;
      stroke: #5c3310;
      stroke-width: 1.8;
      stroke-linecap: round;
    }

    .queue {
      stroke: #ff922b;
      stroke-width: 6;
    }
  `,
})
export class DessinChat {
  readonly position = input.required<Position>();
  protected readonly scene = computed(() => SCENES[this.position()]);
  protected readonly boite = computed(() => `translate(${this.scene().boite.join(' ')})`);
  protected readonly placeDuChat = computed(() => `translate(${this.scene().chat.join(' ')})`);
}
