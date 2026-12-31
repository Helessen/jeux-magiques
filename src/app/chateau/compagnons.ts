import { emblemeEnnemi, tenueEnnemie } from './couleurs-chateau';
import {
  dessinerEmbleme,
  dessinerPersonnage,
  MARGE_ARMES,
  Personnage,
  Pose,
  TENUES,
} from './personnage';
import { Dessin, entourer, lireDessin, peindre, preparer, superposer } from './pixels';

export const enToile = (dessin: Dessin): HTMLCanvasElement =>
  preparer(dessin.largeur, dessin.hauteur, (ctx) => peindre(ctx, dessin));

const PEUR = -1;
const ORDRE: readonly Pose[] = ['garde', 'elan', 'cri'];

/** Les images d'un personnage armé, prêtes à être posées dans une scène. */
export class Figurine {
  private readonly poses: HTMLCanvasElement[];
  private readonly sansArmes: HTMLCanvasElement;
  readonly embleme: HTMLCanvasElement;
  readonly couleur: string;

  constructor(
    personnage: Personnage,
    ajout: (dessin: Dessin) => Dessin = (dessin) => dessin,
    private readonly miroir = false,
  ) {
    this.poses = ORDRE.map((pose) => enToile(ajout(dessinerPersonnage(personnage, pose))));
    this.sansArmes = enToile(ajout(dessinerPersonnage(personnage)));
    this.embleme = enToile(dessinerEmbleme(personnage.embleme));
    this.couleur = TENUES[personnage.tenue].couleur;
  }

  /** Pose les pieds en (x, y). L'image va de 0 à 2 : en garde, l'élan, l'épée levée. */
  peindre(ctx: CanvasRenderingContext2D, x: number, y: number, image: number = 0): void {
    const toile = image === PEUR ? this.sansArmes : this.poses[image];
    const marge = image === PEUR ? { x: 0, y: 0 } : MARGE_ARMES;
    const [centre, haut] = [marge.x + 13, Math.round(y) - marge.y - 37];
    if (!this.miroir) {
      ctx.drawImage(toile, Math.round(x) - centre, haut);
      return;
    }
    ctx.save();
    ctx.scale(-1, 1);
    ctx.drawImage(toile, -Math.round(x) - centre, haut);
    ctx.restore();
  }

  peindreSansArmes(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    this.peindre(ctx, x, y, PEUR);
  }
}

const COULEURS_CHEF = {
  g: '#8b93a7',
  G: '#555d73',
  c: '#f4ead2',
  C: '#c9b58c',
  n: '#241a2b',
  N: '#3d2f47',
  o: '#ffd43b',
  r: '#e03131',
  w: '#ffffff',
};

/** Un casque à cornes, de gros sourcils et une barbe : il fait le fier, mais pas peur. */
const CASQUE_ET_BARBE = [
  'c.....................c',
  'cc...................cc',
  'ccc......ggggg......ccc',
  '.ccc...ggggggggg...ccc.',
  '.Cccc.gggggggggGG.cccC.',
  '..Cccggggggggggggccc C.'.replace(' ', 'C'),
  '...CCgggggoooggggGCC...',
  '....ggggggorogggggG....',
  '....GGGGGGoooGGGGGG....',
  '....nnnnn.....nnnnn....',
  '.....nnnn.....nnnn.....',
  '.......................',
  '.......................',
  '.......................',
  '....n.............n....',
  '....nn.nnnnnnnnn.nn....',
  '....nnnnnnnnnnnnnnn....',
  '....nNnnnwwwwwnnnNn....',
  '.....nNnnnnnnnnnNn.....',
  '......nnNnnnnnNnn......',
  '........nnnNnnn........',
  '..........nnn..........',
];

const CHEF: Personnage = {
  peau: 1,
  coiffure: 6,
  cheveux: 0,
  yeux: 1,
  lunettes: false,
  tenue: 3,
  embleme: 2,
  bouclier: 3,
};

/** Le tabard et le bouclier du château, que l'on ne confond jamais avec ceux de l'enfant. */
const uniforme = (enfant: Personnage, embleme: number) => ({
  tenue: tenueEnnemie(enfant),
  bouclier: tenueEnnemie(enfant),
  embleme: emblemeEnnemi(enfant, embleme),
});

/** Le chef ne porte jamais la couleur ni l'emblème de l'enfant. */
export const creerChef = (enfant: Personnage): Figurine =>
  new Figurine(
    {
      ...CHEF,
      ...uniforme(enfant, CHEF.embleme),
    },
    (dessin) =>
      superposer(dessin.largeur, dessin.hauteur, [
        { dessin },
        {
          dessin: entourer(lireDessin(CASQUE_ET_BARBE, COULEURS_CHEF)),
          x: MARGE_ARMES.x + 2,
          y: MARGE_ARMES.y - 1,
        },
      ]),
    true,
  );

/** Le même casque, sans les cornes ni la barbe du chef. */
const CASQUE = CASQUE_ET_BARBE.slice(0, 9).map((rangee) => rangee.replace(/c/gi, '.'));
const MOUSTACHES = [
  { couleur: '#4a3020', dessin: ['.mmm.mmm.', 'mmmmmmmmm', 'm.......m'] },
  { couleur: '#d0742c', dessin: ['m.......m', 'mmm...mmm', '.mmmmmmm.'] },
  { couleur: '#77706c', dessin: ['..mm.mm..', '..mmmmm..', '...mmm...'] },
];

/** Les gardes du château, habillés comme les archers. */
export const creerGarde = (enfant: Personnage, rang: number): Figurine => {
  const { couleur, dessin: poils } = MOUSTACHES[rang % MOUSTACHES.length];
  const casquer = (dessin: Dessin): Dessin => {
    // Sans armes, il n'y a pas de marge autour du corps
    const arme = dessin.largeur > 27;
    const [x, y] = arme ? [MARGE_ARMES.x + 2, MARGE_ARMES.y - 1] : [2, -1];
    return superposer(dessin.largeur, dessin.hauteur, [
      { dessin },
      { dessin: entourer(lireDessin(CASQUE, COULEURS_CHEF)), x, y },
      { dessin: lireDessin(poils, { m: couleur }), x: x + 7, y: y + 16 },
    ]);
  };
  const garde = { ...CHEF, peau: [1, 3, 0][rang % 3], coiffure: 0, ...uniforme(enfant, 1) };
  return new Figurine(garde, casquer, true);
};

const ROBE = [
  '.....................o...o...o.....'.slice(8, 35),
  '.........o...o...o.........',
  '.........oo.ooo.oo.........',
  '.........ooorooroo.........',
  '.........ooooooooo.........',
];
const JUPE = [
  '.......ddddddddddddd.......',
  '......ddddddddddddddd......',
  '......ddDddddDddddDdd......',
  '.....dddDddddDddddDddd.....',
  '.....ddDdddddDdddddDdd.....',
  '....dddDdddddDdddddDddd....',
  '....ddDddddddDddddddDdd....',
  '...dddDddddddDddddddDddd...',
  '...eeeeeeeeeeeeeeeeeeeee...',
];

/** La princesse, avec sa couronne et sa longue robe. */
export const dessinerPrincesse = (): Dessin => {
  const base = dessinerPersonnage({
    peau: 3,
    coiffure: 2,
    cheveux: 1,
    yeux: 3,
    lunettes: false,
    tenue: 5,
    embleme: 5,
    bouclier: 0,
  });
  const lire = (rangees: readonly string[]) =>
    lireDessin(rangees, { o: '#ffd43b', r: '#e03131', d: '#189aa5', D: '#127680', e: '#ffd43b' });
  return superposer(base.largeur, base.hauteur + 4, [
    { dessin: base, y: 4 },
    { dessin: entourer(superposer(27, 11, [{ dessin: lire(JUPE), y: 1 }])), y: 30 },
    { dessin: entourer(superposer(27, 6, [{ dessin: lire(ROBE.slice(1)), y: 1 }])), y: 1 },
  ]);
};
