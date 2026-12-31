import { Exercice, MODE_UNIQUE, Niveau, Parole } from '../moteur/exercice';
import { creerPioche, intervalle } from '../moteur/hasard';
import { paroleNombre } from '../moteur/paroles';

const PHRASES = {
  attaque: { cle: 'chateau-attaquer', texte: 'À toi ! Prends' },
  epees: { cle: 'chateau-epees', texte: 'épées.' },
  defense: { cle: 'chateau-defendre', texte: 'Protège-toi ! Prends' },
  boucliers: { cle: 'chateau-boucliers', texte: 'boucliers.' },
  rate: { cle: 'chateau-rate', texte: 'Raté !' },
  aie: { cle: 'chateau-aie', texte: 'Aïe !' },
  tuEnAsPris: { cle: 'chateau-tu-en-as-pris', texte: 'Tu en as pris' },
  ilEnFallait: { cle: 'chateau-il-en-fallait', texte: 'Il en fallait' },
} satisfies Record<string, Parole>;

interface NiveauCombat extends Niveau {
  min: number;
  max: number;
}

export interface QuestionCombat {
  /** Vrai pour attaquer avec des épées, faux pour se protéger avec des boucliers. */
  attaque: boolean;
  demande: number;
  /** Toujours plus qu'il n'en faut : l'enfant doit s'arrêter au bon nombre. */
  stock: number;
}

export interface Vies {
  heros: number;
  chef: number;
}

export const VIES_DE_DEPART: Vies = { heros: 3, chef: 3 };

/** Une attaque réussie touche le chef, une défense ratée touche l'enfant. Le reste ne coûte rien. */
export const apresLeCoup = ({ heros, chef }: Vies, attaque: boolean, juste: boolean): Vies => ({
  heros: !attaque && !juste ? heros - 1 : heros,
  chef: attaque && juste ? chef - 1 : chef,
});

/** Le combat contre le chef reprend « Le marchand » : prendre exactement le bon nombre d'objets. */
export const COMBAT: Exercice<QuestionCombat, number, NiveauCombat> = {
  id: 'chateau-combat',
  titre: 'Le chef des méchants',
  emoji: '⚔️',
  categorie: 'maths',
  aide: "Prendre exactement le bon nombre d'épées ou de boucliers, et savoir s'arrêter.",
  nbQuestions: 5,
  paroles: Object.values(PHRASES),
  modes: [MODE_UNIQUE],
  niveaux: [
    { nom: 'Facile (2 à 5)', min: 2, max: 5 },
    { nom: 'Moyen (3 à 7)', min: 3, max: 7 },
    { nom: 'Difficile (4 à 8)', min: 4, max: 8 },
  ],

  creerGenerateur({ niveau: { min, max } }, hasard) {
    const piocher = creerPioche(intervalle(min, max), hasard);
    let attaque = false;
    return () => {
      attaque = !attaque;
      return { attaque, demande: piocher(), stock: max + 2 };
    };
  },

  consigne: ({ attaque, demande }) => ({
    ecrite: attaque
      ? `À l'attaque\u00a0: ${demande} épées\u00a0!`
      : `Protège-toi\u00a0: ${demande} boucliers\u00a0!`,
    parlee: attaque
      ? [PHRASES.attaque, paroleNombre(demande), PHRASES.epees]
      : [PHRASES.defense, paroleNombre(demande), PHRASES.boucliers],
  }),

  notion: ({ attaque, demande }) => `prendre ${demande} ${attaque ? 'épées' : 'boucliers'}`,

  corriger: ({ attaque, demande }, pris) => ({
    juste: pris === demande,
    paroles:
      pris === demande
        ? []
        : [
            attaque ? PHRASES.rate : PHRASES.aie,
            PHRASES.tuEnAsPris,
            paroleNombre(pris),
            PHRASES.ilEnFallait,
            paroleNombre(demande),
          ],
  }),
};
