import { EMBLEMES, Personnage, TENUES } from './personnage';

/**
 * Les couleurs de TENUES, rangées par familles : deux couleurs de la même famille se confondent de
 * loin. Le turquoise ressemble au bleu comme au vert.
 */
const FAMILLES: readonly (readonly string[])[] = [
  ['Bleu', 'Violet'],
  ['Bleu', 'Turquoise'],
  ['Vert', 'Turquoise'],
  ['Rouge', 'Orange'],
];
/** Le violet d'abord : c'est la couleur du château, quand l'enfant ne la porte pas. */
const PREFEREES = ['Violet', 'Rouge', 'Vert', 'Bleu'];

export const seRessemblent = (a: string, b: string): boolean =>
  a === b || FAMILLES.some((famille) => famille.includes(a) && famille.includes(b));

/** Le rang, dans TENUES, d'une couleur bien différente du tabard et du bouclier de l'enfant. */
export const tenueEnnemie = ({ tenue, bouclier }: Personnage): number => {
  const portees = [TENUES[tenue].nom, TENUES[bouclier].nom];
  const nom = PREFEREES.find((c) => !portees.some((portee) => seRessemblent(c, portee)))!;
  return TENUES.findIndex((teinte) => teinte.nom === nom);
};

export const couleurEnnemie = (enfant: Personnage): string => TENUES[tenueEnnemie(enfant)].couleur;

/** Un emblème différent de celui de l'enfant. */
export const emblemeEnnemi = ({ embleme }: Personnage, prefere: number): number =>
  embleme === prefere ? (prefere + 1) % EMBLEMES.length : prefere;
