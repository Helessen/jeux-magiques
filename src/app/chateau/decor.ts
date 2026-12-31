import { CONTOUR } from './pixels';

/** La taille de la scène, en pixels du dessin. L'écran l'agrandit autant qu'il peut. */
export const LARGEUR_SCENE = 256;
export const HAUTEUR_SCENE = 176;

/** Le haut du mur, là où les archers se penchent, et le milieu de chacun d'eux. */
export const HAUT_DU_MUR = 82;
export const CENTRES_ARCHERS = [110, 152, 194] as const;

export const PIERRE = { clair: '#c3c0cf', moyen: '#a7a3b8', fonce: '#837e98', joint: '#8f8aa3' };
const TUILE = { clair: '#e2655c', moyen: '#c4453f', fonce: '#93302f' };
export const HERBE = { clair: '#9bd65f', moyen: '#76bd48', fonce: '#4f9638' };
export const BOIS = { clair: '#a9713f', moyen: '#875530', fonce: '#5f3a20' };

type Ctx = CanvasRenderingContext2D;
export const rect = (ctx: Ctx, couleur: string, x: number, y: number, l: number, h: number) => {
  ctx.fillStyle = couleur;
  ctx.fillRect(x, y, l, h);
};

/** Un hasard toujours pareil : l'herbe et les pierres ne bougent pas d'une partie à l'autre. */
export const parsemer = (graine: number) => () => {
  graine = (graine * 16807) % 2147483647;
  return graine / 2147483647;
};

/** Deux couleurs mélangées en damier, pour passer de l'une à l'autre comme sur une vieille console. */
const trame = (ctx: Ctx, couleur: string, y: number, hauteur: number) => {
  ctx.fillStyle = couleur;
  for (let j = 0; j < hauteur; j++) {
    for (let x = (y + j) % 2; x < LARGEUR_SCENE; x += 2) ctx.fillRect(x, y + j, 1, 1);
  }
};

const colline = (ctx: Ctx, couleur: string, centre: number, sommet: number, demi: number) => {
  ctx.fillStyle = couleur;
  for (let x = Math.max(0, centre - demi); x < Math.min(LARGEUR_SCENE, centre + demi); x++) {
    const y = Math.round(sommet + ((x - centre) / demi) ** 2 * (148 - sommet));
    ctx.fillRect(x, y, 1, 148 - y);
  }
};

export const peindreCiel = (ctx: Ctx): void => {
  const bandes = ['#64b5f0', '#83c8f5', '#a3d9f8', '#c5e9f9', '#e4f5f4'];
  bandes.forEach((couleur, i) => {
    rect(ctx, couleur, 0, i * 26, LARGEUR_SCENE, 60);
    if (i > 0) trame(ctx, bandes[i - 1], i * 26, 3);
  });
  // Le soleil
  for (const [couleur, rayon] of [
    ['#fff3b8', 13],
    ['#ffe066', 10],
  ] as const) {
    ctx.fillStyle = couleur;
    for (let y = -rayon; y <= rayon; y++) {
      const demi = Math.round(Math.sqrt(rayon * rayon - y * y));
      ctx.fillRect(38 - demi, 42 + y, demi * 2 + 1, 1);
    }
  }
  colline(ctx, '#a9d8c0', 30, 92, 90);
  colline(ctx, '#a9d8c0', 240, 84, 80);
  colline(ctx, '#8ac99a', 90, 108, 100);
  colline(ctx, '#8ac99a', 10, 114, 60);
};

export const peindreNuage = (ctx: Ctx, x: number, y: number): void => {
  rect(ctx, '#d6ecf8', x, y + 5, 30, 4);
  rect(ctx, '#ffffff', x + 1, y + 4, 28, 3);
  rect(ctx, '#ffffff', x + 5, y + 1, 9, 4);
  rect(ctx, '#ffffff', x + 13, y - 1, 9, 5);
};

/** Des pierres en quinconce, chacune avec un bord clair et un bord foncé. */
export const pierres = (ctx: Ctx, x: number, y: number, l: number, h: number, graine: number) => {
  const hasard = parsemer(graine);
  rect(ctx, PIERRE.moyen, x, y, l, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, l, h);
  ctx.clip();
  for (let j = 0; j * 7 < h; j++) {
    for (let i = -1; i * 12 < l; i++) {
      const [px, py] = [x + i * 12 + (j % 2) * 6, y + j * 7];
      const sort = hasard();
      if (sort > 0.8) rect(ctx, '#b3afc2', px, py, 12, 7);
      if (sort < 0.15) rect(ctx, '#9c97ae', px, py, 12, 7);
      rect(ctx, PIERRE.joint, px, py + 6, 12, 1);
      rect(ctx, PIERRE.joint, px + 11, py, 1, 7);
      if (sort > 0.5) rect(ctx, PIERRE.clair, px + 1, py, 5, 1);
    }
  }
  ctx.restore();
};

const tour = (ctx: Ctx, x: number, graine: number) => {
  const l = 30;
  rect(ctx, CONTOUR, x - 1, 62, l + 2, 88);
  pierres(ctx, x, 62, l, 87, graine);
  // L'ombre d'un côté et la lumière de l'autre donnent la rondeur
  rect(ctx, PIERRE.clair, x, 62, 2, 87);
  rect(ctx, PIERRE.fonce, x + l - 5, 62, 5, 87);
  rect(ctx, PIERRE.joint, x + l - 8, 62, 3, 87);
  // Le chemin de ronde de la tour
  rect(ctx, CONTOUR, x - 4, 55, l + 8, 10);
  rect(ctx, PIERRE.clair, x - 3, 56, l + 6, 3);
  rect(ctx, PIERRE.moyen, x - 3, 59, l + 6, 5);
  // Le toit
  for (let i = 0; i < 34; i++) {
    const demi = Math.floor(((i + 1) * 19) / 34);
    const [centre, y] = [x + l / 2, 21 + i];
    rect(ctx, CONTOUR, centre - demi - 1, y, demi * 2 + 2, 1);
    rect(ctx, TUILE.moyen, centre - demi, y, demi * 2, 1);
    rect(ctx, TUILE.clair, centre - demi, y, Math.ceil(demi * 0.6), 1);
    rect(ctx, TUILE.fonce, centre + Math.floor(demi * 0.5), y, Math.ceil(demi * 0.5), 1);
    if (i % 5 === 4) rect(ctx, TUILE.fonce, centre - demi, y, demi * 2, 1);
  }
  // Une fenêtre
  rect(ctx, CONTOUR, x + 10, 76, 9, 15);
  rect(ctx, CONTOUR, x + 11, 75, 7, 1);
  rect(ctx, '#ffd43b', x + 12, 78, 5, 12);
  rect(ctx, CONTOUR, x + 14, 78, 1, 12);
  rect(ctx, CONTOUR, x + 12, 83, 5, 1);
  rect(ctx, PIERRE.clair, x + 9, 91, 11, 1);
};

/** Ce qui passe devant les archers : le mur, ses créneaux, les tours et la porte. */
export const peindreChateau = (ctx: Ctx): void => {
  const [gauche, droite] = [84, 220];
  rect(ctx, CONTOUR, gauche, HAUT_DU_MUR - 1, droite - gauche, 68);
  pierres(ctx, gauche, HAUT_DU_MUR, droite - gauche, 67, 7);
  rect(ctx, PIERRE.clair, gauche, HAUT_DU_MUR, droite - gauche, 2);
  rect(ctx, PIERRE.fonce, gauche, HAUT_DU_MUR + 7, droite - gauche, 1);
  // Les créneaux, entre les archers
  for (const x of [89, 131, 173, 215]) {
    rect(ctx, CONTOUR, x - 8, HAUT_DU_MUR - 11, 16, 12);
    rect(ctx, PIERRE.moyen, x - 7, HAUT_DU_MUR - 10, 14, 11);
    rect(ctx, PIERRE.clair, x - 7, HAUT_DU_MUR - 10, 14, 2);
    rect(ctx, PIERRE.fonce, x + 5, HAUT_DU_MUR - 8, 2, 9);
    rect(ctx, PIERRE.joint, x - 3, HAUT_DU_MUR - 4, 5, 1);
  }
  tour(ctx, 62, 11);
  tour(ctx, 214, 23);
  peindrePorte(ctx);
};

const peindrePorte = (ctx: Ctx) => {
  const [x, y] = [134, 102];
  // L'arche de pierre, puis le noir de l'entrée
  rect(ctx, CONTOUR, x - 1, y + 5, 38, 43);
  rect(ctx, CONTOUR, x + 3, y, 30, 6);
  rect(ctx, PIERRE.clair, x, y + 6, 36, 42);
  rect(ctx, PIERRE.clair, x + 4, y + 1, 28, 6);
  for (let j = 0; j < 6; j++) {
    rect(ctx, PIERRE.fonce, x, y + 12 + j * 7, 4, 1);
    rect(ctx, PIERRE.fonce, x + 32, y + 12 + j * 7, 4, 1);
  }
  rect(ctx, CONTOUR, x + 4, y + 9, 28, 39);
  rect(ctx, CONTOUR, x + 8, y + 5, 20, 5);
  // La herse
  for (let i = 0; i < 5; i++) {
    rect(ctx, '#7c86a0', x + 6 + i * 6, y + 6 + (i === 0 || i === 4 ? 4 : 0), 2, 40);
    rect(ctx, '#aab4cb', x + 6 + i * 6, y + 6 + (i === 0 || i === 4 ? 4 : 0), 1, 40);
  }
  for (const j of [14, 24, 34]) rect(ctx, '#7c86a0', x + 4, y + j, 28, 2);
};

export const peindreSol = (ctx: Ctx): void => {
  const hasard = parsemer(42);
  rect(ctx, HERBE.moyen, 0, 146, LARGEUR_SCENE, 30);
  rect(ctx, HERBE.clair, 0, 146, LARGEUR_SCENE, 2);
  // Le chemin jusqu'à la porte s'élargit vers nous
  for (let y = 148; y < HAUTEUR_SCENE; y++) {
    const demi = 13 + Math.round((y - 148) * 0.9);
    rect(ctx, '#cfa368', 152 - demi, y, demi * 2, 1);
    rect(ctx, '#e6c288', 152 - demi + 2, y, demi * 2 - 5, 1);
  }
  for (let i = 0; i < 150; i++) {
    const [x, y] = [Math.floor(hasard() * LARGEUR_SCENE), 150 + Math.floor(hasard() * 25)];
    const chemin = Math.abs(x - 152) < 18 + (y - 148) * 0.9;
    if (chemin) {
      if (i % 4 === 0) rect(ctx, '#c4965a', x, y, 2, 1);
    } else {
      rect(ctx, i % 3 ? HERBE.fonce : HERBE.clair, x, y, 1, 2);
      if (i % 11 === 0) {
        rect(ctx, i % 2 ? '#ffffff' : '#ff9fc6', x - 1, y - 1, 3, 1);
        rect(ctx, i % 2 ? '#ffffff' : '#ff9fc6', x, y - 2, 1, 3);
        rect(ctx, '#ffd43b', x, y - 1, 1, 1);
      }
    }
  }
  // Un buisson de chaque côté
  for (const [x, y] of [
    [224, 152],
    [240, 156],
  ]) {
    // Des bandes de plus en plus larges : le buisson est rond
    const demis = [4, 6, 8, 9, 10, 10, 11, 11, 11, 10];
    demis.forEach((demi, i) => {
      rect(ctx, CONTOUR, x - demi - 1, y - 6 + i, demi * 2 + 2, 2);
    });
    rect(ctx, CONTOUR, x - 4, y - 7, 8, 1);
    demis.forEach((demi, i) => {
      rect(ctx, HERBE.fonce, x - demi, y - 6 + i, demi * 2, 1);
      if (i < 6) rect(ctx, HERBE.moyen, x - demi + 1, y - 5 + i, demi + 2, 1);
      if (i < 3) rect(ctx, HERBE.clair, x - demi + 2, y - 4 + i, 4, 1);
    });
  }
};

/** Le panneau de bois où est écrite la lettre d'un archer. Doré pour celui que l'on vise. */
export const peindrePanneau = (ctx: Ctx, centre: number, y: number, vise: boolean): void => {
  const bord = vise ? '#ffd43b' : BOIS.clair;
  rect(ctx, BOIS.fonce, centre - 1, y + 24, 3, 8);
  rect(ctx, CONTOUR, centre - 15, y, 31, 26);
  rect(ctx, bord, centre - 14, y + 1, 29, 24);
  rect(ctx, '#fff8e6', centre - 12, y + 3, 25, 20);
  if (vise) rect(ctx, '#fffdf5', centre - 12, y + 3, 25, 10);
};

/** Un drapeau qui ondule. La phase avance avec le temps. */
export const peindreDrapeau = (
  ctx: Ctx,
  x: number,
  y: number,
  couleur: string,
  phase: number,
  embleme?: HTMLCanvasElement,
): void => {
  const [l, h] = embleme ? [17, 13] : [13, 8];
  for (let i = 0; i < l; i++) {
    const vague = Math.round(Math.sin(phase + i * 0.55) * (i / l) * 1.6);
    rect(ctx, CONTOUR, x + i, y + vague - 1, 1, h + 2);
    rect(ctx, couleur, x + i, y + vague, 1, h);
    if (embleme && i >= 5 && i < 12)
      ctx.drawImage(embleme, i - 5, 0, 1, 7, x + i, y + vague + 3, 1, 7);
  }
  rect(ctx, CONTOUR, x + l, y, 1, h);
};

export const peindreMat = (ctx: Ctx, x: number, y: number, hauteur: number): void => {
  rect(ctx, CONTOUR, x - 1, y - 1, 4, hauteur + 1);
  rect(ctx, BOIS.moyen, x, y, 2, hauteur);
  rect(ctx, BOIS.clair, x, y, 1, hauteur);
  rect(ctx, '#ffd43b', x, y - 2, 2, 2);
};
