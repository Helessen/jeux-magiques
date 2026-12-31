import { Exercice, Mode, Niveau } from '../moteur/exercice';
import { creerPioche, intervalle, melanger, nombresProches } from '../moteur/hasard';
import { compter } from '../moteur/indice';
import { CA_FAIT, CE_NEST_PAS, COMPTONS, ET, paroleNombre } from '../moteur/paroles';

const PHRASES = {
  boiteConsigne: { cle: 'boite-consigne', texte: 'Combien en manque-t-il pour faire' },
  compteCasesVides: { cle: 'compte-cases-vides', texte: 'Compte les cases vides !' },
  dansLeSac: { cle: 'dans-le-sac', texte: 'Dans le sac, il faut' },
  ajouteBilles: { cle: 'ajoute-billes', texte: 'billes. Ajoute celles qui manquent !' },
  maintenant: { cle: 'maintenant-il-y-en-a', texte: 'Maintenant, il y en a' },
  jenVeux: { cle: 'jen-veux', texte: "J'en veux" },
};

interface NiveauBoite extends Niveau {
  taille: number;
  /** Nombre de cases déjà remplies, au minimum et au maximum. */
  min: number;
  max: number;
}

interface ModeBoite extends Mode {
  /** Vrai si l'enfant ajoute lui-même les billes dans un sac, faux s'il choisit un nombre. */
  sac: boolean;
}

/** Un sac où les billes sont en désordre : rien ne montre combien il reste de places. */
export interface Sac {
  /** Les places des billes, dans l'ordre où elles arrivent. */
  places: readonly number[];
  /** Le nombre de billes à côté du sac : toujours plus qu'il n'en faut. */
  reserve: number;
}

export interface QuestionBoite {
  /** Le nombre à atteindre : 5 ou 10. */
  taille: number;
  /** Ce qu'il y a déjà dans la boîte ou dans le sac. */
  remplies: number;
  manque: number;
  /** Les nombres proposés, ou null avec le sac. */
  choix: number[] | null;
  sac: Sac | null;
}

/** De quoi placer toutes les billes, même si l'enfant y verse toute la réserve : 9 et 11. */
export const PLACES_DU_SAC = 20;

/** La réponse est ce qui manque : un nombre choisi, ou le nombre de billes ajoutées. */
export const BOITE_10: Exercice<QuestionBoite, number, NiveauBoite, ModeBoite> = {
  id: 'boite10',
  titre: 'La boîte à 10',
  emoji: '🟦',
  categorie: 'maths',
  classes: ['GS', 'CP'],
  aide: "Trouver combien il manque pour remplir la boîte : décomposer les nombres (7 et 3, ça fait 10). Avec le sac, les billes sont en désordre : l'enfant ajoute lui-même celles qui manquent, et doit s'arrêter au bon moment.",
  nbQuestions: 10,
  paroles: Object.values(PHRASES),
  modes: [
    { nom: '🟦 La boîte bien rangée', sac: false, dOrigine: true, simple: true },
    { nom: '👝 Compléter une collection', sac: true },
  ],
  niveaux: [
    { nom: '⭐ Facile (boîte à 5)', taille: 5, min: 1, max: 4 },
    { nom: '⭐⭐ Moyen (boîte à 10, déjà 5 ou plus)', taille: 10, min: 5, max: 9 },
    { nom: '⭐⭐⭐ Difficile (boîte à 10)', taille: 10, min: 1, max: 9 },
  ],

  creerGenerateur({ niveau: { taille, min, max }, mode: { sac } }, hasard) {
    const piocher = creerPioche(intervalle(min, max), hasard);
    return () => {
      const remplies = piocher();
      const manque = taille - remplies;
      return {
        taille,
        remplies,
        manque,
        choix: sac ? null : nombresProches(manque, 4, 1, taille, hasard),
        sac: sac
          ? {
              places: melanger(intervalle(0, PLACES_DU_SAC - 1), hasard),
              // La même réserve à chaque question du niveau : elle ne donne pas la réponse
              reserve: taille - min + 2,
            }
          : null,
      };
    };
  },

  consigne: ({ taille, sac }) =>
    sac
      ? {
          ecrite: `Il faut ${taille} billes dans le sac\u00a0!`,
          parlee: [PHRASES.dansLeSac, paroleNombre(taille), PHRASES.ajouteBilles],
        }
      : {
          ecrite: `Combien en manque-t-il pour faire ${taille} ?`,
          parlee: [PHRASES.boiteConsigne, paroleNombre(taille)],
        },

  notion: ({ remplies, taille }) => `${remplies} et combien font ${taille}`,

  corriger({ taille, remplies, manque, sac }, reponse) {
    if (reponse === manque) {
      return {
        juste: true,
        paroles: [paroleNombre(remplies), ET, paroleNombre(manque), CA_FAIT, paroleNombre(taille)],
      };
    }
    return {
      juste: false,
      paroles: sac
        ? [
            PHRASES.maintenant,
            paroleNombre(remplies + reponse),
            PHRASES.jenVeux,
            paroleNombre(taille),
          ]
        : [CE_NEST_PAS, paroleNombre(reponse), PHRASES.compteCasesVides],
    };
  },

  indice: ({ taille, remplies, manque, sac }, erreurs) =>
    sac
      ? {
          ecrit: `Comptons les billes du sac. Il en faut ${taille}`,
          etapes: [
            { paroles: [COMPTONS] },
            ...compter(1, remplies + erreurs.at(-1)!),
            { paroles: [PHRASES.jenVeux, paroleNombre(taille)] },
          ],
        }
      : {
          ecrit: 'Comptons les cases vides',
          etapes: [{ paroles: [COMPTONS] }, ...compter(1, manque)],
        },
};
