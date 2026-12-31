import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';
import { AppliInstallee } from './services/appli-installee';
import { Echeances } from './services/echeances';
import { bloquerPincement } from './services/pincement';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    // Garde l'application sur l'appareil, sauf avec « npm start » où le code change sans cesse
    provideServiceWorker('ngsw-worker.js', { enabled: !isDevMode() }),
    provideAppInitializer(() => inject(AppliInstallee).demarrer()),
    provideAppInitializer(() => inject(Echeances).demarrer()),
    provideAppInitializer(bloquerPincement),
  ],
};
