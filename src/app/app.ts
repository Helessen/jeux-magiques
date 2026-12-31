import { Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MessageEcheance } from './ecrans/message-echeance/message-echeance';
import { Echeances } from './services/echeances';

@Component({
  selector: 'app-root',
  imports: [MessageEcheance, RouterOutlet],
  template: `
    <main [inert]="message()">
      <h1>Les Jeux Magiques</h1>
      <router-outlet />
    </main>
    @if (message()) {
      <app-message-echeance />
    }
  `,
})
export class App {
  private readonly echeances = inject(Echeances);
  /** Un groupe a été effacé, ou va l'être : l'écran attend que le message soit lu. */
  protected readonly message = computed(
    () => this.echeances.nouveaux().length > 0 || this.echeances.rappel() !== null,
  );
}
