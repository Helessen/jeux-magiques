import { Parole } from '../moteur/exercice';
import { slug } from '../moteur/texte';

/** Banque de mots illustrés, partagée par les jeux de lecture. */
export interface Mot {
  emoji: string;
  mot: string;
  /** Le mot avec son article : « le chat ». */
  nom: string;
  /** Nombre de syllabes à l'oral, ou null si c'est ambigu (« gi-rafe » ou « gi-ra-fe » ?). */
  syllabes: number | null;
  /** Premier son, et non première lettre : « cerise » commence par le son « s ». */
  debut: string;
  /** Dernier son, ou null si le mot ne sert pas aux rimes. */
  rime: string | null;
  /** Famille de mots, ou null si le mot n'en a pas. */
  theme: string | null;
}

type Ligne = [
  emoji: string,
  mot: string,
  nom: string,
  syllabes: number | null,
  debut: string,
  rime: string | null,
  theme: string | null,
];

const LIGNES: Ligne[] = [
  // emoji, mot, avec article, syl, debut, rime, theme
  // --- Animaux ---
  ['🐱', 'chat', 'le chat', 1, 'ch', 'a', 'animaux'],
  ['🐶', 'chien', 'le chien', 1, 'ch', 'in', 'animaux'],
  ['🐰', 'lapin', 'le lapin', 2, 'l', 'in', 'animaux'],
  ['🐷', 'cochon', 'le cochon', 2, 'k', 'on', 'animaux'],
  ['🐑', 'mouton', 'le mouton', 2, 'm', 'on', 'animaux'],
  ['🐟', 'poisson', 'le poisson', 2, 'p', 'on', 'animaux'],
  ['🦋', 'papillon', 'le papillon', 3, 'p', 'on', 'animaux'],
  ['🐘', 'éléphant', "l'éléphant", 3, 'é', 'an', 'animaux'],
  ['🐊', 'crocodile', 'le crocodile', null, 'k', null, 'animaux'],
  ['🐢', 'tortue', 'la tortue', 2, 't', 'u', 'animaux'],
  ['🦒', 'girafe', 'la girafe', null, 'j', null, 'animaux'],
  ['🐍', 'serpent', 'le serpent', 2, 's', 'an', 'animaux'],
  ['🐭', 'souris', 'la souris', 2, 's', 'i', 'animaux'],
  ['🦆', 'canard', 'le canard', 2, 'k', null, 'animaux'],
  ['🐬', 'dauphin', 'le dauphin', 2, 'd', 'in', 'animaux'],
  ['🦘', 'kangourou', 'le kangourou', 3, 'k', 'ou', 'animaux'],
  ['🦉', 'hibou', 'le hibou', 2, 'i', 'ou', 'animaux'],
  ['🐺', 'loup', 'le loup', 1, 'l', 'ou', 'animaux'],
  ['🦊', 'renard', 'le renard', 2, 'r', null, 'animaux'],
  ['🦈', 'requin', 'le requin', 2, 'r', 'in', 'animaux'],
  ['🐨', 'koala', 'le koala', 3, 'k', 'a', 'animaux'],
  ['🐼', 'panda', 'le panda', 2, 'p', 'a', 'animaux'],
  ['🦍', 'gorille', 'le gorille', null, 'g', null, 'animaux'],
  ['🕷️', 'araignée', "l'araignée", 3, 'a', 'é', 'animaux'],
  ['🐝', 'abeille', "l'abeille", null, 'a', null, 'animaux'],
  ['🐌', 'escargot', "l'escargot", 3, 'è', 'o', 'animaux'],
  ['🐻', 'ours', "l'ours", 1, 'ou', null, 'animaux'],
  ['🐦', 'oiseau', "l'oiseau", 2, 'oi', 'o', 'animaux'],
  ['🐉', 'dragon', 'le dragon', 2, 'd', 'on', null],
  ['🐤', 'poussin', 'le poussin', 2, 'p', 'in', 'animaux'],
  ['🐔', 'poule', 'la poule', null, 'p', null, 'animaux'],
  ['🐸', 'grenouille', 'la grenouille', null, 'g', null, 'animaux'],
  ['🦓', 'zèbre', 'le zèbre', null, 'z', null, 'animaux'],
  ['🐯', 'tigre', 'le tigre', null, 't', null, 'animaux'],
  ['🐮', 'vache', 'la vache', null, 'v', null, 'animaux'],
  // --- Nourriture ---
  ['🍎', 'pomme', 'la pomme', null, 'p', null, 'nourriture'],
  ['🍌', 'banane', 'la banane', null, 'b', null, 'nourriture'],
  ['🍋', 'citron', 'le citron', 2, 's', 'on', 'nourriture'],
  ['🍍', 'ananas', "l'ananas", 3, 'a', null, 'nourriture'],
  ['🥕', 'carotte', 'la carotte', null, 'k', null, 'nourriture'],
  ['🎂', 'gâteau', 'le gâteau', 2, 'g', 'o', 'nourriture'],
  ['🍕', 'pizza', 'la pizza', 2, 'p', 'a', 'nourriture'],
  ['🍫', 'chocolat', 'le chocolat', 3, 'ch', 'a', 'nourriture'],
  ['🍚', 'riz', 'le riz', 1, 'r', 'i', 'nourriture'],
  ['🍓', 'fraise', 'la fraise', null, 'f', null, 'nourriture'],
  ['🍇', 'raisin', 'le raisin', 2, 'r', 'in', 'nourriture'],
  ['🍬', 'bonbon', 'le bonbon', 2, 'b', 'on', 'nourriture'],
  ['🥝', 'kiwi', 'le kiwi', 2, 'k', 'i', 'nourriture'],
  ['🍊', 'orange', "l'orange", null, 'o', null, 'nourriture'],
  ['🍅', 'tomate', 'la tomate', null, 't', null, 'nourriture'],
  ['🥛', 'lait', 'le lait', 1, 'l', 'è', 'nourriture'],
  ['🧀', 'fromage', 'le fromage', null, 'f', null, 'nourriture'],
  ['🍞', 'pain', 'le pain', 1, 'p', 'in', 'nourriture'],
  ['🌽', 'maïs', 'le maïs', 2, 'm', null, 'nourriture'],
  ['🍒', 'cerise', 'la cerise', null, 's', null, 'nourriture'],
  ['🧃', 'jus', 'le jus', 1, 'j', 'u', 'nourriture'],
  ['🍦', 'glace', 'la glace', null, 'g', null, 'nourriture'],
  // --- Transports ---
  ['⛵', 'bateau', 'le bateau', 2, 'b', 'o', 'transports'],
  ['🚲', 'vélo', 'le vélo', 2, 'v', 'o', 'transports'],
  ['✈️', 'avion', "l'avion", null, 'a', 'on', 'transports'],
  ['🏍️', 'moto', 'la moto', 2, 'm', 'o', 'transports'],
  ['🚀', 'fusée', 'la fusée', 2, 'f', 'é', 'transports'],
  ['🚁', 'hélicoptère', "l'hélicoptère", null, 'é', null, 'transports'],
  ['🚜', 'tracteur', 'le tracteur', 2, 't', null, 'transports'],
  ['🚚', 'camion', 'le camion', null, 'k', 'on', 'transports'],
  ['🚆', 'train', 'le train', 1, 't', 'in', 'transports'],
  ['🚗', 'voiture', 'la voiture', null, 'v', null, 'transports'],
  ['🚌', 'bus', 'le bus', 1, 'b', null, 'transports'],
  // --- Objets ---
  ['🏠', 'maison', 'la maison', 2, 'm', 'on', null],
  ['🏰', 'château', 'le château', 2, 'ch', 'o', null],
  ['🎈', 'ballon', 'le ballon', 2, 'b', 'on', 'objets'],
  ['📖', 'livre', 'le livre', null, 'l', null, 'objets'],
  ['📱', 'téléphone', 'le téléphone', null, 't', null, 'objets'],
  ['💻', 'ordinateur', "l'ordinateur", 4, 'o', null, 'objets'],
  ['☂️', 'parapluie', 'le parapluie', 3, 'p', 'i', 'objets'],
  ['🛏️', 'lit', 'le lit', 1, 'l', 'i', 'objets'],
  ['🔑', 'clé', 'la clé', 1, 'k', 'é', 'objets'],
  ['🎲', 'dé', 'le dé', 1, 'd', 'é', 'objets'],
  ['🎁', 'cadeau', 'le cadeau', 2, 'k', 'o', 'objets'],
  ['🥁', 'tambour', 'le tambour', 2, 't', null, 'objets'],
  ['🔨', 'marteau', 'le marteau', 2, 'm', 'o', 'objets'],
  ['🖌️', 'pinceau', 'le pinceau', 2, 'p', 'o', 'objets'],
  ['✂️', 'ciseaux', 'les ciseaux', 2, 's', 'o', 'objets'],
  ['🕯️', 'bougie', 'la bougie', 2, 'b', 'i', 'objets'],
  ['🎸', 'guitare', 'la guitare', null, 'g', null, 'objets'],
  ['🧸', 'nounours', 'le nounours', 2, 'n', null, 'objets'],
  ['📰', 'journal', 'le journal', 2, 'j', null, 'objets'],
  ['🤖', 'robot', 'le robot', 2, 'r', 'o', 'objets'],
  ['👓', 'lunettes', 'les lunettes', null, 'l', null, null],
  // --- Vêtements ---
  ['🎩', 'chapeau', 'le chapeau', 2, 'ch', 'o', 'vetements'],
  ['🧤', 'gants', 'les gants', 1, 'g', 'an', 'vetements'],
  ['👟', 'chaussure', 'la chaussure', null, 'ch', null, 'vetements'],
  ['👗', 'robe', 'la robe', null, 'r', null, 'vetements'],
  ['👖', 'pantalon', 'le pantalon', 3, 'p', 'on', 'vetements'],
  // --- Corps ---
  ['🦶', 'pied', 'le pied', 1, 'p', 'é', 'corps'],
  ['👃', 'nez', 'le nez', 1, 'n', 'é', 'corps'],
  ['✋', 'main', 'la main', 1, 'm', 'in', 'corps'],
  ['👂', 'oreille', "l'oreille", null, 'o', null, 'corps'],
  ['🦷', 'dent', 'la dent', 1, 'd', 'an', 'corps'],
  ['👄', 'bouche', 'la bouche', null, 'b', null, 'corps'],
  // --- Nature ---
  ['☀️', 'soleil', 'le soleil', 2, 's', null, 'nature'],
  ['🌙', 'lune', 'la lune', null, 'l', null, 'nature'],
  ['⭐', 'étoile', "l'étoile", null, 'é', null, 'nature'],
  ['☁️', 'nuage', 'le nuage', null, 'n', null, 'nature'],
  ['🔥', 'feu', 'le feu', 1, 'f', 'eu', 'nature'],
  ['🌸', 'fleur', 'la fleur', 1, 'f', null, 'nature'],
  ['🎄', 'sapin', 'le sapin', 2, 's', 'in', 'nature'],
  ['🏝️', 'île', "l'île", 1, 'i', null, 'nature'],
];

export const MOTS: readonly Mot[] = LIGNES.map(
  ([emoji, mot, nom, syllabes, debut, rime, theme]) => ({
    emoji,
    mot,
    nom,
    syllabes,
    debut,
    rime,
    theme,
  }),
);

/** Le mot avec son article, prêt à être dit : « le chat ». */
export const paroleNom = (mot: Mot): Parole => ({ cle: `nom-${slug(mot.mot)}`, texte: mot.nom });

/** Le mot seul, prêt à être dit : « chat ». */
export const paroleMot = (mot: Mot): Parole => ({ cle: `mot-${slug(mot.mot)}`, texte: mot.mot });
