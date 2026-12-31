import { paroleLettre } from '../donnees/lettres';
import { PRENOMS } from '../donnees/prenoms';
import { Exercice, Mode, Niveau } from '../moteur/exercice';
import { creerPioche, Hasard, melanger } from '../moteur/hasard';
import { seuilSelonChoix } from '../moteur/indice';
import { ESSAIE_ENCORE } from '../moteur/paroles';
import { slug } from '../moteur/texte';
import { motPrenom, PRENOM_EXEMPLE } from './prenom';

const PHRASES = {
  ouEstTonPrenom: { cle: 'ou-est-ton-prenom', texte: 'Où est ton prénom ?' },
  cestTonPrenom: { cle: 'cest-ton-prenom', texte: "Oui, c'est ton prénom :" },
  pasTonPrenom: { cle: 'pas-ton-prenom', texte: "Non, ce n'est pas ton prénom." },
  tonPrenomCommence: { cle: 'ton-prenom-commence', texte: 'Ton prénom commence par' },
};

interface NiveauMonPrenom extends Niveau {
  nbCartes: number;
  /** Les autres prénoms commencent comme celui de l'enfant. */
  ressemblants: boolean;
}

interface ModeMonPrenom extends Mode {
  avecModele: boolean;
}

export interface Etiquette {
  texte: string;
}

export interface QuestionMonPrenom {
  avecModele: boolean;
  cartes: Etiquette[];
  bonne: Etiquette;
}

const initiale = (prenom: string): string => slug(prenom)[0];

/** Compare les longueurs, puis le début : plus le nombre est petit, plus on peut les confondre. */
const difference = (a: string, b: string): number =>
  Math.abs(a.length - b.length) + (slug(a).slice(0, 2) === slug(b).slice(0, 2) ? 0 : 2);

/** Renvoie la fonction qui tire les prénoms des autres étiquettes. */
const autresPrenoms = (
  prenom: string,
  { nbCartes, ressemblants }: NiveauMonPrenom,
  hasard: Hasard,
) => {
  const possibles = PRENOMS.filter((p) => slug(p) !== slug(prenom));
  const memeInitiale = possibles.filter((p) => initiale(p) === initiale(prenom));
  const differents = possibles.filter((p) => initiale(p) !== initiale(prenom));
  if (ressemblants) {
    return () => {
      const proches = melanger(memeInitiale, hasard);
      // Peu de prénoms commencent par un X : on complète avec ceux qui ont la même longueur
      const complement = melanger(differents, hasard).sort(
        (a, b) => difference(a, prenom) - difference(b, prenom),
      );
      return [...proches, ...complement].slice(0, nbCartes - 1);
    };
  }
  const piocher = creerPioche(differents, hasard);
  return () => {
    const choisis: string[] = [];
    while (choisis.length < nbCartes - 1) {
      const candidat = piocher();
      // Une initiale différente sur chaque étiquette
      if (!choisis.some((p) => initiale(p) === initiale(candidat))) choisis.push(candidat);
    }
    return choisis;
  };
};

export const MON_PRENOM: Exercice<QuestionMonPrenom, Etiquette, NiveauMonPrenom, ModeMonPrenom> = {
  id: 'mon-prenom',
  titre: 'Où est mon prénom ?',
  emoji: '🏷️',
  categorie: 'lecture',
  classes: ['PS'],
  aide: "Reconnaître l'étiquette de son prénom, en majuscules comme à l'école. Les autres prénoms sont pris dans une liste de l'application, et non parmi les enfants de la classe.",
  nbQuestions: 6,
  paroles: Object.values(PHRASES),
  parolesPour: (prenom) => {
    const { texte, parole } = motPrenom(prenom);
    return [parole, paroleLettre(texte[0])];
  },
  modes: [
    { nom: '🏷️ Trouve ton étiquette', avecModele: false },
    { nom: '👀 Avec le modèle', avecModele: true, simple: true },
  ],
  niveaux: [
    { nom: '⭐ Facile (2 étiquettes)', nbCartes: 2, ressemblants: false, deuxChoix: true },
    { nom: '⭐⭐ Moyen (4 étiquettes)', nbCartes: 4, ressemblants: false },
    { nom: '⭐⭐⭐ Difficile (même première lettre)', nbCartes: 4, ressemblants: true },
  ],

  creerGenerateur({ niveau, mode: { avecModele }, prenom = PRENOM_EXEMPLE }, hasard) {
    const { texte } = motPrenom(prenom);
    const tirerAutres = autresPrenoms(texte, niveau, hasard);
    return () => {
      const bonne = { texte };
      const autres = tirerAutres().map((autre) => ({ texte: autre }));
      return { avecModele, cartes: melanger([bonne, ...autres], hasard), bonne };
    };
  },

  consigne: ({ bonne }) => ({
    ecrite: 'Où est ton prénom ?',
    parlee: [PHRASES.ouEstTonPrenom, motPrenom(bonne.texte).parole],
  }),

  notion: ({ bonne }) => `le prénom ${bonne.texte}`,

  corriger: ({ bonne }, choisie) =>
    choisie === bonne
      ? { juste: true, paroles: [PHRASES.cestTonPrenom, motPrenom(bonne.texte).parole] }
      : { juste: false, paroles: [PHRASES.pasTonPrenom, ESSAIE_ENCORE] },

  // L'étiquette s'affiche en haut de l'écran : l'enfant peut la comparer aux autres
  indice: ({ bonne }) => ({
    ecrit: `Regarde bien : ${bonne.texte}`,
    etapes: [{ paroles: [PHRASES.tonPrenomCommence, paroleLettre(bonne.texte[0])] }],
  }),

  seuilIndice: ({ cartes }) => seuilSelonChoix(cartes.length),
};
