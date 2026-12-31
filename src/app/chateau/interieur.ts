import { BOIS, HAUTEUR_SCENE, LARGEUR_SCENE, PIERRE, pierres, rect } from './decor';
import { CONTOUR } from './pixels';

type Ctx = CanvasRenderingContext2D;

/** Une salle du château : un mur de pierre dans l'ombre et un sol de grandes dalles. */
export const peindreSalle = (ctx: Ctx, sol: number, graine: number): void => {
  pierres(ctx, 0, 0, LARGEUR_SCENE, sol, graine);
  ctx.fillStyle = 'rgb(45 32 70 / 52%)';
  ctx.fillRect(0, 0, LARGEUR_SCENE, sol);
  rect(ctx, CONTOUR, 0, sol - 1, LARGEUR_SCENE, 1);
  rect(ctx, '#8d7f95', 0, sol, LARGEUR_SCENE, HAUTEUR_SCENE - sol);
  rect(ctx, '#a497ab', 0, sol, LARGEUR_SCENE, 2);
  for (let j = 0, y = sol + 8; y < HAUTEUR_SCENE; j++, y += 9) {
    rect(ctx, '#74677d', 0, y, LARGEUR_SCENE, 1);
    for (let x = (j % 2) * 18; x < LARGEUR_SCENE; x += 36) rect(ctx, '#74677d', x, y - 8, 1, 8);
  }
};

/** Une torche, dont la flamme a trois images. */
export const peindreTorche = (ctx: Ctx, x: number, y: number, temps: number): void => {
  ctx.fillStyle = 'rgb(255 190 80 / 13%)';
  for (const r of [22, 15]) {
    for (let j = -r; j <= r; j++) {
      const demi = Math.round(Math.sqrt(r * r - j * j));
      ctx.fillRect(x - demi, y - 4 + j, demi * 2, 1);
    }
  }
  rect(ctx, CONTOUR, x - 2, y + 2, 5, 14);
  rect(ctx, BOIS.moyen, x - 1, y + 3, 3, 12);
  rect(ctx, CONTOUR, x - 4, y + 1, 9, 4);
  rect(ctx, '#8a93a8', x - 3, y + 2, 7, 2);
  const image = Math.floor(temps / 140 + x) % 3;
  const penche = [-1, 0, 1][image];
  rect(ctx, '#e8590c', x - 3, y - 5, 7, 6);
  rect(ctx, '#e8590c', x - 2 + penche, y - 9 - image, 4, 5 + image);
  rect(ctx, '#ffa94d', x - 2, y - 4, 5, 5);
  rect(ctx, '#ffd43b', x - 1 + penche, y - 5, 2, 4);
};

export const peindreBanniere = (
  ctx: Ctx,
  x: number,
  y: number,
  couleur: string,
  embleme?: HTMLCanvasElement,
): void => {
  rect(ctx, CONTOUR, x - 1, y - 1, 19, 34);
  rect(ctx, couleur, x, y, 17, 32);
  rect(ctx, '#ffd43b', x, y, 17, 2);
  for (let i = 0; i < 8; i++) {
    rect(ctx, PIERRE.fonce, x + 8 - i, y + 32 - Math.floor(i / 2) * 0 - (7 - i), 1 + i * 2, 1);
  }
  if (embleme) ctx.drawImage(embleme, x + 5, y + 9);
};

/** Des étoiles qui tournent autour d'une tête, ou des étincelles. */
export const peindreEtoiles = (ctx: Ctx, x: number, y: number, part: number): void => {
  ctx.fillStyle = '#ffd43b';
  for (let n = 0; n < 5; n++) {
    const angle = part * 7 + (n * Math.PI * 2) / 5;
    const [ex, ey] = [Math.round(x + Math.cos(angle) * 14), Math.round(y + Math.sin(angle) * 5)];
    ctx.fillRect(ex - 1, ey, 3, 1);
    ctx.fillRect(ex, ey - 1, 1, 3);
  }
};

export const peindreEclats = (ctx: Ctx, x: number, y: number, part: number): void => {
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI * 2) / 10;
    const loin = 4 + part * (12 + (i % 3) * 5);
    ctx.fillStyle = ['#ffffff', '#ffd43b', '#ff922b'][i % 3];
    ctx.fillRect(
      Math.round(x + Math.cos(angle) * loin),
      Math.round(y + Math.sin(angle) * loin),
      2,
      2,
    );
  }
};

export const peindreConfettis = (ctx: Ctx, age: number): void => {
  const couleurs = ['#ffd43b', '#ff6b6b', '#4dabf7', '#69db7c', '#f783ac'];
  for (let i = 0; i < 60; i++) {
    const y = ((i * 37) % 90) - 90 + age * (0.045 + (i % 5) * 0.008);
    if (y > HAUTEUR_SCENE) continue;
    ctx.fillStyle = couleurs[i % 5];
    const x = (i * 53) % LARGEUR_SCENE;
    ctx.fillRect(Math.round(x + Math.sin(age / 300 + i) * 3), Math.round(y), 2, i % 2 ? 2 : 3);
  }
};

const disque = (ctx: Ctx, x: number, y: number, r: number): void => {
  for (let j = -r; j <= r; j++) {
    const demi = Math.round(Math.sqrt(r * r - j * j));
    ctx.fillRect(x - demi, y + j, demi * 2 + 1, 1);
  }
};

/** Un « pouf » en trois images : le nuage gonfle, puis se défait. */
export const peindreNuage = (ctx: Ctx, x: number, y: number, part: number): void => {
  if (part < 0 || part >= 1) return;
  const image = Math.floor(part * 3);
  const [loin, rayon] = [
    [5, 7],
    [9, 9],
    [15, 4],
  ][image];
  for (const [bord, couleur] of [
    [1, CONTOUR],
    [0, '#ffffff'],
  ] as const) {
    ctx.fillStyle = couleur;
    for (let n = 0; n < 7; n++) {
      const angle = (n * Math.PI * 2) / 7;
      const [dx, dy] = [Math.cos(angle) * loin, Math.sin(angle) * loin * 0.8];
      disque(ctx, Math.round(x + dx), Math.round(y + dy), rayon + bord - (n % 2));
    }
    if (image < 2) disque(ctx, Math.round(x), Math.round(y), rayon + bord);
  }
};
