import {
  BOIS,
  HAUTEUR_SCENE,
  HERBE,
  LARGEUR_SCENE,
  parsemer,
  peindreCiel,
  peindreDrapeau,
  peindreMat,
  PIERRE,
  pierres,
  rect,
} from './decor';
import { dessinerEmbleme, dessinerPersonnage, Personnage, TENUES } from './personnage';
import { CONTOUR, peindre, preparer } from './pixels';

type Ctx = CanvasRenderingContext2D;

/** Un coup de bélier tient en trois images : en arrière, en route, puis l'impact. */
export const DUREE_IMAGE_BELIER = 110;
const IMAGES = [
  { recul: -12, choc: false },
  { recul: 2, choc: false },
  { recul: 15, choc: true },
] as const;

/** Le mur est vu de côté : il descend vers nous, d'une colonne à l'autre. */
const MUR = { gauche: 140, droite: 232, sol: 128, pente: 0.32 };
const solDuMur = (x: number) => Math.round(MUR.sol + (x - MUR.gauche) * MUR.pente);
/** La face du mur, dessinée droite avant d'être penchée. */
const FACE = { largeur: MUR.droite - MUR.gauche, hauteur: 170 };
const PORTE = { x: 22, y: 82, largeur: 50, hauteur: 88 };

const peindreFond = (ctx: Ctx) => {
  peindreCiel(ctx);
  rect(ctx, HERBE.moyen, 0, 128, LARGEUR_SCENE, 48);
  rect(ctx, HERBE.clair, 0, 128, LARGEUR_SCENE, 2);
  // Le chemin mène à la porte
  for (let y = 138; y < 168; y++) {
    const bord = Math.round(Math.abs(y - 153) ** 2 / 26);
    rect(ctx, '#cfa368', 0, y, 200 - bord, 1);
    if (y > 139 && y < 166) rect(ctx, '#e6c288', 0, y, 197 - bord, 1);
  }
  const hasard = parsemer(9);
  for (let i = 0; i < 90; i++) {
    const [x, y] = [Math.floor(hasard() * LARGEUR_SCENE), 131 + Math.floor(hasard() * 43)];
    if (y > 136 && y < 169) {
      if (i % 3 === 0 && y > 141 && y < 164) rect(ctx, '#c4965a', x, y, 2, 1);
    } else rect(ctx, i % 3 ? HERBE.fonce : HERBE.clair, x, y, 1, 2);
  }
};

/** Le mur et l'entrée, avec la cour du château au fond, sans la herse. */
const peindreFace = (ctx: Ctx) => {
  pierres(ctx, 0, 0, FACE.largeur, FACE.hauteur, 5);
  const { x, y, largeur, hauteur } = PORTE;
  rect(ctx, CONTOUR, x - 6, y + 4, largeur + 12, hauteur);
  rect(ctx, CONTOUR, x - 1, y - 5, largeur + 2, 10);
  rect(ctx, PIERRE.clair, x - 5, y + 5, largeur + 10, hauteur);
  rect(ctx, PIERRE.clair, x, y - 4, largeur, 10);
  for (let j = 0; j < 12; j++) {
    rect(ctx, PIERRE.fonce, x - 5, y + 11 + j * 8, 5, 1);
    rect(ctx, PIERRE.fonce, x + largeur, y + 11 + j * 8, 5, 1);
  }
  rect(ctx, CONTOUR, x, y + 5, largeur, hauteur);
  rect(ctx, CONTOUR, x + 5, y, largeur - 10, 6);
  // La cour, dans l'ombre
  rect(ctx, '#4a4560', x + 4, y + 12, largeur - 8, hauteur - 12);
  rect(ctx, '#5d5776', x + 10, y + 22, largeur - 20, hauteur - 40);
  rect(ctx, '#6f6552', x + 4, y + hauteur - 20, largeur - 8, 20);
};

/** Les barreaux selon les dégâts : intacts, tordus, puis presque tous cassés. */
const peindreHerse = (ctx: Ctx, degats: number) => {
  const { x, y, largeur, hauteur } = PORTE;
  const barreau = (bx: number, by: number, l: number, h: number) => {
    rect(ctx, '#6b7590', bx, by, l, h);
    rect(ctx, '#b6c0d6', bx, by, l > h ? l : 1, l > h ? 1 : h);
  };
  // Le trou s'agrandit autour de l'endroit frappé
  const [centre, rayon] = [y + 54, [0, 13, 25][degats] ?? 99];
  for (let i = 0; i < 6; i++) {
    const bx = x + 2 + i * 9;
    const loin = Math.abs(bx + 1 - (x + largeur / 2)) / 25;
    const trou = Math.round(rayon * Math.max(0, 1.15 - loin));
    if (trou < 2) {
      barreau(bx, y + 4, 3, hauteur - 4);
      continue;
    }
    barreau(bx, y + 4, 3, centre - trou - y - 4);
    barreau(bx, centre + trou, 3, y + hauteur - centre - trou);
    // Le bout des barreaux cassés part de travers
    rect(ctx, '#b6c0d6', bx + (i % 2 ? 2 : -2), centre - trou, 3, 2);
    rect(ctx, '#b6c0d6', bx + (i % 2 ? -2 : 2), centre + trou - 2, 3, 2);
  }
  for (let j = 0; j < 6; j++) {
    const by = y + 14 + j * 13;
    const trou = Math.max(0, rayon - Math.abs(by - centre) * 0.6);
    if (trou < 3) barreau(x, by, largeur, 3);
    else {
      barreau(x, by, Math.max(0, largeur / 2 - trou), 3);
      barreau(x + largeur / 2 + trou, by, Math.max(0, largeur / 2 - trou), 3);
    }
  }
};

/** Le cadre du bélier, avec son toit et ses roues : il ne bouge pas, seul le tronc se balance. */
const peindreCadre = (ctx: Ctx, devant: boolean) => {
  const bois = (x: number, y: number, l: number, h: number) => {
    rect(ctx, CONTOUR, x - 1, y - 1, l + 2, h + 2);
    rect(ctx, BOIS.moyen, x, y, l, h);
    rect(ctx, BOIS.clair, x, y, l > h ? l : 1, l > h ? 1 : h);
  };
  if (!devant) {
    for (const x of [72, 130]) bois(x, 88, 4, 58);
    return;
  }
  for (const x of [64, 122]) bois(x, 90, 5, 62);
  bois(58, 146, 82, 5);
  // Le toit de planches
  for (let j = 0; j < 12; j++) {
    const retrait = 12 - j;
    rect(ctx, CONTOUR, 54 + retrait, 78 + j, 90 - retrait * 2 + 2, 2);
    rect(
      ctx,
      j % 4 === 3 ? BOIS.fonce : j < 4 ? BOIS.clair : BOIS.moyen,
      55 + retrait,
      78 + j,
      90 - retrait * 2,
      1,
    );
  }
  rect(ctx, CONTOUR, 54, 90, 92, 1);
  for (const cx of [72, 128]) {
    for (let y = -8; y <= 8; y++) {
      const demi = Math.round(Math.sqrt(64 - y * y));
      rect(ctx, CONTOUR, cx - demi - 1, 154 + y, demi * 2 + 3, 1);
      if (Math.abs(y) < 8) rect(ctx, BOIS.moyen, cx - demi + 1, 154 + y, demi * 2 - 1, 1);
    }
    rect(ctx, BOIS.fonce, cx - 5, 154, 11, 1);
    rect(ctx, BOIS.fonce, cx, 149, 1, 11);
    rect(ctx, '#ffd43b', cx - 1, 153, 3, 3);
  }
};

/** Le tronc et sa tête de bélier en bronze. Le bout de la tête est à droite du dessin. */
const TRONC = { largeur: 126, hauteur: 26 };
const peindreTronc = (ctx: Ctx) => {
  rect(ctx, CONTOUR, 0, 5, 106, 14);
  rect(ctx, BOIS.moyen, 1, 6, 104, 12);
  rect(ctx, BOIS.clair, 1, 6, 104, 3);
  rect(ctx, BOIS.fonce, 1, 15, 104, 3);
  rect(ctx, '#d9a868', 1, 6, 3, 12);
  for (let i = 0; i < 7; i++) rect(ctx, BOIS.fonce, 9 + i * 13, 10 + (i % 3) * 2, 7, 1);
  for (const x of [32, 66, 94]) {
    rect(ctx, CONTOUR, x - 1, 5, 6, 14);
    rect(ctx, '#8a93a8', x, 5, 4, 14);
    rect(ctx, '#c9d1e0', x, 6, 4, 2);
  }
  // La tête
  rect(ctx, CONTOUR, 102, 2, 20, 20);
  rect(ctx, CONTOUR, 120, 7, 6, 13);
  rect(ctx, '#e0a53c', 103, 3, 18, 18);
  rect(ctx, '#e0a53c', 120, 8, 5, 11);
  rect(ctx, '#ffd98a', 104, 3, 16, 3);
  rect(ctx, '#ffd98a', 120, 8, 5, 2);
  rect(ctx, '#ad7420', 103, 18, 22, 1);
  rect(ctx, CONTOUR, 117, 8, 2, 3);
  rect(ctx, CONTOUR, 123, 11, 2, 1);
  // La corne en spirale
  rect(ctx, CONTOUR, 104, 5, 11, 13);
  rect(ctx, '#f4ead2', 105, 6, 9, 11);
  rect(ctx, '#c9b58c', 107, 8, 7, 1);
  rect(ctx, '#c9b58c', 107, 8, 1, 7);
  rect(ctx, '#c9b58c', 107, 14, 5, 1);
  rect(ctx, '#c9b58c', 111, 11, 1, 4);
};

/** Le bélier devant la porte : l'enfant frappe, la herse cède un peu plus à chaque mot trouvé. */
export class SceneHerse {
  private readonly fond = preparer(LARGEUR_SCENE, HAUTEUR_SCENE, peindreFond);
  private readonly faces = [0, 1, 2, 3].map((degats) =>
    preparer(FACE.largeur, FACE.hauteur, (ctx) => {
      peindreFace(ctx);
      if (degats < 3) peindreHerse(ctx, degats);
    }),
  );
  private readonly cote = preparer(LARGEUR_SCENE - MUR.droite, HAUTEUR_SCENE, (ctx) => {
    pierres(ctx, 0, 0, LARGEUR_SCENE - MUR.droite, HAUTEUR_SCENE, 31);
    rect(ctx, PIERRE.clair, 0, 0, 2, HAUTEUR_SCENE);
  });
  private readonly cadre = [false, true].map((devant) =>
    preparer(LARGEUR_SCENE, HAUTEUR_SCENE, (ctx) => peindreCadre(ctx, devant)),
  );
  private readonly tronc = preparer(TRONC.largeur, TRONC.hauteur, peindreTronc);
  private readonly heros: HTMLCanvasElement;
  private readonly embleme: HTMLCanvasElement;
  private readonly couleur: string;
  private coup = -Infinity;
  private grosCoup = false;

  constructor(
    personnage: Personnage,
    private readonly calme: boolean,
  ) {
    const dessin = dessinerPersonnage(personnage);
    const embleme = dessinerEmbleme(personnage.embleme);
    this.heros = preparer(dessin.largeur, dessin.hauteur, (ctx) => peindre(ctx, dessin));
    this.embleme = preparer(7, 7, (ctx) => peindre(ctx, embleme));
    this.couleur = TENUES[personnage.tenue].couleur;
  }

  /** Un gros coup casse des barreaux : il fait voler des éclats. */
  frapper(maintenant: number, gros = false): void {
    this.coup = maintenant;
    this.grosCoup = gros;
  }

  peindre(ctx: Ctx, degats: number, maintenant: number): void {
    const temps = this.calme ? 0 : maintenant;
    const age = maintenant - this.coup;
    const rang = Math.floor(age / DUREE_IMAGE_BELIER);
    // L'impact reste un peu plus longtemps que les autres images : on sent mieux le choc
    const image = age < 0 || rang > 4 ? null : IMAGES[Math.min(2, rang)];
    const secousse = image?.choc && !this.calme ? (Math.floor(age / 45) % 2 ? 1 : -1) : 0;

    ctx.drawImage(this.fond, 0, 0);
    peindreMat(ctx, 8, 84, 62);
    peindreDrapeau(ctx, 10, 85, this.couleur, temps / 260, this.embleme);
    this.peindreMur(ctx, degats, secousse);
    ctx.drawImage(this.cadre[0], 0, 0);
    const recul = image?.recul ?? 0;
    // L'enfant pousse le tronc et avance avec lui
    ctx.fillStyle = 'rgb(43 29 46 / 25%)';
    ctx.fillRect(29 + recul / 2, 155, 22, 3);
    ctx.drawImage(this.heros, Math.round(25 + recul / 2), 120);
    for (const x of [74, 132]) this.peindreCorde(ctx, x, recul);
    ctx.drawImage(this.tronc, 40 + recul, 110);
    ctx.drawImage(this.cadre[1], 0, 0);
    if (image?.choc) this.peindreEclats(ctx, age - DUREE_IMAGE_BELIER * 2);
  }

  /** Le mur est recopié colonne par colonne, chacune un peu plus bas : il paraît vu de côté. */
  private peindreMur(ctx: Ctx, degats: number, secousse: number): void {
    const face = this.faces[Math.min(3, degats)];
    for (let i = 0; i < FACE.largeur; i++) {
      const x = MUR.gauche + i;
      const dansPorte = i >= PORTE.x && i < PORTE.x + PORTE.largeur;
      const haut = solDuMur(x) - FACE.hauteur + (dansPorte ? secousse : 0);
      ctx.drawImage(face, i, 0, 1, FACE.hauteur, x, haut, 1, FACE.hauteur);
    }
    rect(ctx, CONTOUR, MUR.gauche - 1, 0, 1, MUR.sol);
    ctx.drawImage(
      this.cote,
      0,
      solDuMur(MUR.droite) - HAUTEUR_SCENE,
      LARGEUR_SCENE - MUR.droite,
      HAUTEUR_SCENE,
      MUR.droite,
      solDuMur(MUR.droite) - HAUTEUR_SCENE,
      LARGEUR_SCENE - MUR.droite,
      HAUTEUR_SCENE,
    );
  }

  private peindreCorde(ctx: Ctx, x: number, recul: number): void {
    for (let y = 90; y < 116; y++) {
      rect(ctx, '#e8d5a8', Math.round(x + (recul * (y - 90)) / 26), y, 2, 1);
    }
  }

  private peindreEclats(ctx: Ctx, age: number): void {
    const nombre = this.grosCoup ? 16 : 7;
    for (let i = 0; i < nombre; i++) {
      const angle = Math.PI * (0.6 + (i / nombre) * 1.2);
      const loin = 5 + (age / 22) * (1 + (i % 3) * 0.4);
      const x = Math.round(182 + Math.cos(angle) * loin);
      const y = Math.round(121 + Math.sin(angle) * loin);
      rect(ctx, i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#ffd43b' : '#ff922b', x, y, 2, 2);
    }
  }
}
