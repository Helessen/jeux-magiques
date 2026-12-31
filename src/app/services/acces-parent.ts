import { inject, Injectable } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { entierAuHasard, Hasard } from '../moteur/hasard';

export interface Multiplication {
  a: number;
  b: number;
}

export const creerMultiplication = (hasard: Hasard): Multiplication => ({
  a: entierAuHasard(6, 9, hasard),
  b: entierAuHasard(3, 9, hasard),
});

/** Une barrière pour les jeunes enfants, et non une vraie sécurité : il n'y a pas de mot de passe. */
@Injectable({ providedIn: 'root' })
export class AccesParent {
  private ouvert = false;

  get estOuvert(): boolean {
    return this.ouvert;
  }

  ouvrir({ a, b }: Multiplication, reponse: number): boolean {
    this.ouvert = reponse === a * b;
    return this.ouvert;
  }

  fermer(): void {
    this.ouvert = false;
  }
}

/** Renvoie vers la multiplication tant que l'accès n'est pas ouvert. */
export const gardeParent: CanActivateFn = () =>
  inject(AccesParent).estOuvert || inject(Router).createUrlTree(['/parent/acces']);
