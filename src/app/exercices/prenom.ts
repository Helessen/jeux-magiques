import { FAMILLE } from '../donnees/famille';
import { paroleLettre } from '../donnees/lettres';
import { MOTS, paroleMot } from '../donnees/mots';
import { Modele } from '../moteur/cartes';
import { Exercice, Mode, Niveau, Parole } from '../moteur/exercice';
import { creerPioche, melanger } from '../moteur/hasard';
import { ESSAIE_ENCORE, NON_CEST_LE } from '../moteur/paroles';
import { slug } from '../moteur/texte';

const PHRASES = {
  prenomConsigne: { cle: 'prenom-consigne', texte: 'Écris le mot :' },
  chercheLe: { cle: 'cherche-le', texte: "La lettre suivante, c'est le" },
  tuAsEcrit: { cle: 'tu-as-ecrit', texte: 'Tu as écrit' },
};

interface MotAEcrire {
  texte: string;
  emoji: string;
  parole: Parole;
}

interface NiveauPrenom extends Niveau {
  avecModele: boolean;
}

interface ModePrenom extends Mode {
  /** Les mots à écrire, qui peuvent dépendre de l'enfant. */
  mots: (prenom: string) => MotAEcrire[];
}

export interface QuestionPrenom {
  mot: MotAEcrire;
  modele: Modele;
  /** Les lettres du mot, mélangées. */
  lettres: string[];
}

const estLettre = (caractere: string): boolean => /\p{L}/u.test(caractere);

const motPersonnel = (texte: string, emoji: string): MotAEcrire => ({
  texte,
  emoji,
  parole: { cle: `ecrit-${slug(texte)}`, texte: texte[0] + texte.slice(1).toLowerCase() },
});

/** Mots de 3 à 5 lettres sans accent. */
const PETITS_MOTS = MOTS.filter((m) => /^[a-z]{3,5}$/.test(m.mot)).map((m) => ({
  texte: m.mot.toUpperCase(),
  emoji: m.emoji,
  parole: paroleMot(m),
}));

const MOTS_FAMILLE = FAMILLE.map((texte) => motPersonnel(texte, '👨‍👩‍👦'));

export const motPrenom = (prenom: string) => motPersonnel(prenom.toLocaleUpperCase('fr'), '😀');

/** Pour essayer le jeu sans enfant choisi. */
export const PRENOM_EXEMPLE = 'Léo';

const MODES: ModePrenom[] = [
  { nom: '😀 Mon prénom', mots: (prenom) => [motPrenom(prenom)], nbQuestions: 3 },
  {
    nom: '👨‍👩‍👦 La famille',
    mots: () => MOTS_FAMILLE,
    nbQuestions: FAMILLE.length,
  },
  { nom: '🐱 Petits mots', mots: () => PETITS_MOTS },
];

/** Le mot, et chaque lettre que l'enfant peut essayer. */
const parolesDuMot = ({ texte, parole }: MotAEcrire): Parole[] => [
  parole,
  ...[...texte].filter(estLettre).map(paroleLettre),
];

/** Ajoute tout seul les tirets et les espaces qui suivent : l'enfant n'écrit que les lettres. */
export const completer = (mot: string, ecrit: string): string => {
  let fin = ecrit.length;
  while (fin < mot.length && !estLettre(mot[fin])) fin++;
  return ecrit + mot.slice(ecrit.length, fin);
};

/** La réponse est ce que l'enfant a écrit : le mot entier, ou le début suivi d'une mauvaise lettre. */
export const PRENOM_EN_MORCEAUX: Exercice<QuestionPrenom, string, NiveauPrenom, ModePrenom> = {
  id: 'prenom',
  titre: 'Mon prénom en morceaux',
  emoji: '✏️',
  categorie: 'lecture',
  classes: ['GS'],
  aide: "Remettre les lettres dans l'ordre en les touchant une par une.",
  nbQuestions: 8,
  paroles: [...Object.values(PHRASES), ...[...MOTS_FAMILLE, ...PETITS_MOTS].flatMap(parolesDuMot)],
  parolesPour: (prenom) => parolesDuMot(motPrenom(prenom)),
  modes: MODES,
  niveaux: [
    { nom: '👀 Avec le modèle', avecModele: true },
    { nom: '🧠 Sans modèle (de mémoire)', avecModele: false },
  ],

  creerGenerateur({ niveau: { avecModele }, mode: { mots }, prenom = PRENOM_EXEMPLE }, hasard) {
    const piocher = creerPioche(mots(prenom), hasard);
    return () => {
      const mot = piocher();
      return {
        mot,
        modele: avecModele ? { texte: mot.texte, image: false } : { texte: mot.emoji, image: true },
        lettres: melanger([...mot.texte].filter(estLettre), hasard),
      };
    };
  },

  consigne: ({ mot, modele }) => ({
    ecrite: modele.image ? 'Écris le mot de mémoire :' : 'Écris le mot avec les lettres :',
    parlee: [PHRASES.prenomConsigne, mot.parole],
  }),

  notion: ({ mot }) => `le mot ${mot.texte}`,

  corriger: ({ mot }, ecrit) =>
    ecrit === mot.texte
      ? { juste: true, paroles: [PHRASES.tuAsEcrit, mot.parole] }
      : {
          juste: false,
          paroles: [NON_CEST_LE, paroleLettre(ecrit.slice(-1)), ESSAIE_ENCORE],
        },

  indice: ({ mot }, erreurs) => {
    // Le dernier essai s'arrête à la mauvaise lettre : on montre celle qu'il fallait
    const lettre = mot.texte[erreurs.at(-1)!.length - 1];
    return {
      ecrit: `La lettre suivante : ${lettre}`,
      etapes: [{ paroles: [PHRASES.chercheLe, paroleLettre(lettre)], cible: lettre }],
    };
  },
};
