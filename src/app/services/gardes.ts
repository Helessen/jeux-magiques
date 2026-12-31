import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Echeances } from './echeances';
import { Profils } from './profils';

export const chargerProfils: CanActivateFn = async () => {
  await inject(Echeances).verifier();
  return true;
};

/** Demande qui joue avant d'ouvrir le menu ou un jeu. */
export const gardeProfil: CanActivateFn = async () => {
  const [profils, echeances, routeur] = [inject(Profils), inject(Echeances), inject(Router)];
  await echeances.verifier();
  return profils.actif() !== null || routeur.createUrlTree(['/profils']);
};

/** Après `gardeProfil`. Une adresse gardée en favori n'ouvre pas un château que l'adulte a masqué. */
export const gardeChateau: CanActivateFn = () =>
  !!inject(Profils).actif()?.chateau || inject(Router).createUrlTree(['/']);
