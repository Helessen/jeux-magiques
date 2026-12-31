import { Parole } from '../moteur/exercice';
import { MOTS, paroleNom } from './mots';

export interface Couleur {
  nom: string;
  /** Le code de la couleur à l'écran. */
  code: string;
}

/** De la plus connue à la moins connue : les niveaux prennent les premières. */
export const COULEURS: readonly Couleur[] = [
  { nom: 'rouge', code: '#f03e3e' },
  { nom: 'bleu', code: '#1c7ed6' },
  { nom: 'jaune', code: '#ffd43b' },
  { nom: 'vert', code: '#37b24d' },
  { nom: 'orange', code: '#fd7e14' },
  { nom: 'rose', code: '#ff8fc8' },
  { nom: 'marron', code: '#7b4a2d' },
  { nom: 'violet', code: '#7048e8' },
  { nom: 'noir', code: '#212529' },
  { nom: 'blanc', code: '#ffffff' },
  { nom: 'gris', code: '#9aa1a8' },
];

export const paroleCouleur = ({ nom }: Pick<Couleur, 'nom'>): Parole => ({
  cle: `couleur-${nom}`,
  texte: nom,
});

/** Un objet qui a toujours la même couleur, dans la vie comme sur les images des appareils. */
export interface ObjetColore {
  emoji: string;
  couleur: string;
  parole: Parole;
}

const DE_LA_BANQUE: Record<string, string> = {
  rouge: 'fraise tomate cerise',
  bleu: 'pantalon',
  jaune: 'banane citron poussin soleil',
  vert: 'grenouille crocodile sapin',
  orange: 'carotte renard',
  rose: 'cochon fleur',
  marron: 'ours chocolat',
  violet: 'raisin',
  noir: 'araignée chapeau',
  blanc: 'mouton lait',
  gris: 'souris éléphant',
};

export const OBJETS_COLORES: readonly ObjetColore[] = [
  ...Object.entries(DE_LA_BANQUE).flatMap(([couleur, mots]) =>
    mots.split(' ').map((nom) => {
      const mot = MOTS.find((m) => m.mot === nom)!;
      return { emoji: mot.emoji, couleur, parole: paroleNom(mot) };
    }),
  ),
  { emoji: '💧', couleur: 'bleu', parole: { cle: 'nom-goutte', texte: "la goutte d'eau" } },
  { emoji: '🌊', couleur: 'bleu', parole: { cle: 'nom-mer', texte: 'la mer' } },
  { emoji: '🍆', couleur: 'violet', parole: { cle: 'nom-aubergine', texte: "l'aubergine" } },
];
