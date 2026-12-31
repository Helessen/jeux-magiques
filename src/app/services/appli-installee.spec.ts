import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { AppliInstallee } from './appli-installee';

@Component({ template: '' })
class Vide {}

describe('AppliInstallee', () => {
  const preparer = (isEnabled = true) => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const faux = {
      isEnabled,
      versionUpdates: new Subject<{ type: string }>(),
      unrecoverable: new Subject<void>(),
      checkForUpdate: vi.fn(() => Promise.reject(new Error('hors ligne'))),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', component: Vide }]),
        { provide: SwUpdate, useValue: faux },
      ],
    });
    const appli = TestBed.inject(AppliInstallee);
    const recharger = vi.spyOn(appli, 'recharger').mockImplementation(() => undefined);
    appli.demarrer();
    return { faux, recharger, routeur: TestBed.inject(Router) };
  };

  afterEach(() => vi.unstubAllGlobals());

  it('attend le retour au menu pour passer à la nouvelle version', async () => {
    const { faux, recharger, routeur } = preparer();
    await routeur.navigateByUrl('/jeu/combien');
    faux.versionUpdates.next({ type: 'VERSION_READY' });
    await routeur.navigateByUrl('/jeu/lettres');
    expect(recharger).not.toHaveBeenCalled();
    await routeur.navigateByUrl('/');
    expect(recharger).toHaveBeenCalledOnce();
  });

  it('ne recharge rien sans nouvelle version', async () => {
    const { faux, recharger, routeur } = preparer();
    faux.versionUpdates.next({ type: 'NO_NEW_VERSION_DETECTED' });
    await routeur.navigateByUrl('/');
    expect(recharger).not.toHaveBeenCalled();
  });

  it("cherche une version quand l'application revient à l'écran, même sans Internet", () => {
    const { faux } = preparer();
    document.dispatchEvent(new Event('visibilitychange'));
    expect(faux.checkForUpdate).toHaveBeenCalledOnce();
  });

  it('ne fait rien pendant le développement', async () => {
    const { faux, recharger, routeur } = preparer(false);
    faux.versionUpdates.next({ type: 'VERSION_READY' });
    await routeur.navigateByUrl('/');
    expect(recharger).not.toHaveBeenCalled();
  });
});
