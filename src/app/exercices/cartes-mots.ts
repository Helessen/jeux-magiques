import { Mot } from '../donnees/mots';
import { Carte } from '../moteur/cartes';

/** Une carte qui montre l'image d'un mot. */
export interface CarteMot extends Carte {
  mot: Mot;
}

export const carteMot = (mot: Mot): CarteMot => ({ affichage: mot.emoji, mot });

/** Sons faciles à confondre, évités aux niveaux facile et moyen. */
const SONS_PROCHES = ['p b', 't d', 'f v', 's ch', 's z', 'ch j', 'k g', 'm n'];

export const sonsProches = (a: string, b: string): boolean =>
  SONS_PROCHES.includes(`${a} ${b}`) || SONS_PROCHES.includes(`${b} ${a}`);
