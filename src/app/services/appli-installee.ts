import { inject, Injectable } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';

/** Les écrans où recharger la page n'interrompt rien. */
const ECRANS_CALMES = ['/', '/profils'];

/** Ce qui change une fois l'application en ligne ou installée : mises à jour et données gardées. */
@Injectable({ providedIn: 'root' })
export class AppliInstallee {
  private readonly misesAJour = inject(SwUpdate);
  private readonly routeur = inject(Router);
  private versionPrete = false;

  demarrer(): void {
    // Avec « npm start », il n'y a pas de service worker : toujours la dernière version du code
    if (!this.misesAJour.isEnabled) return;

    this.misesAJour.versionUpdates.subscribe((evenement) => {
      if (evenement.type === 'VERSION_READY') this.versionPrete = true;
    });
    // Le navigateur a effacé une partie des fichiers gardés : on les reprend sur le serveur
    this.misesAJour.unrecoverable.subscribe(() => this.recharger());
    this.routeur.events.subscribe((evenement) => {
      if (!(evenement instanceof NavigationEnd) || !this.versionPrete) return;
      if (ECRANS_CALMES.includes(evenement.urlAfterRedirects)) this.recharger();
    });
    // Une tablette garde souvent l'application ouverte plusieurs jours, sans jamais la relancer
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.chercherVersion();
    });

    if (matchMedia('(display-mode: standalone)').matches) this.protegerDonnees();
  }

  /** Séparé pour être remplacé dans les tests. */
  recharger(): void {
    location.reload();
  }

  private chercherVersion(): void {
    // Sans Internet, la recherche échoue : on garde la version actuelle
    this.misesAJour.checkForUpdate().catch(() => false);
  }

  /** Demande au navigateur de ne pas effacer les résultats quand l'appareil manque de place. */
  private protegerDonnees(): void {
    navigator.storage?.persist().catch(() => false);
  }
}
