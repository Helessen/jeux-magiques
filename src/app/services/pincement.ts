/**
 * Empêche d'agrandir la page en écartant deux doigts sur le pavé tactile. Ce geste, facile à faire
 * sans le vouloir, pousse une partie de l'écran dehors alors que le navigateur affiche toujours 100 %.
 * Sur un écran tactile, c'est `touch-action` qui s'en charge (styles.css).
 *
 * Le navigateur annonce ce geste comme « Ctrl + molette », même si personne n'appuie sur Ctrl. On
 * regarde donc si la touche est vraiment enfoncée, pour garder le zoom habituel du navigateur.
 */
export const bloquerPincement = (): void => {
  let ctrlEnfonce = false;
  addEventListener('keydown', (e) => (ctrlEnfonce = e.ctrlKey));
  addEventListener('keyup', (e) => (ctrlEnfonce = e.ctrlKey));
  addEventListener('blur', () => (ctrlEnfonce = false));
  addEventListener(
    'wheel',
    (e) => {
      const agrandit = e.deltaY < 0; // rapprocher les doigts reste permis, pour revenir à la normale
      if (agrandit && e.ctrlKey && !ctrlEnfonce) e.preventDefault();
    },
    { passive: false }, // sans cela, le navigateur n'attend pas notre réponse pour agrandir
  );
};
