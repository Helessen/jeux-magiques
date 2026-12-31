import { afterNextRender, DestroyRef, ElementRef, inject, Signal } from '@angular/core';

/** Vrai si la personne a demandé moins de mouvements dans les réglages de son appareil. */
export const estCalme = (): boolean =>
  !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const attendre = (ms: number): Promise<void> => new Promise((fini) => setTimeout(fini, ms));

/** Redessine la scène à chaque image de l'écran, jusqu'à la fin de l'épreuve. */
export const animer = (
  toile: Signal<ElementRef<HTMLCanvasElement>>,
  dessiner: (ctx: CanvasRenderingContext2D, maintenant: number) => void,
): void => {
  let image = 0;
  inject(DestroyRef).onDestroy(() => cancelAnimationFrame(image));
  afterNextRender(() => {
    const ctx = toile().nativeElement.getContext('2d');
    if (!ctx) return;
    const suivante = (maintenant: number) => {
      dessiner(ctx, maintenant);
      image = requestAnimationFrame(suivante);
    };
    image = requestAnimationFrame(suivante);
  });
};
