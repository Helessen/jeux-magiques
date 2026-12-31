import { CHEMIN } from '../exercices/chemin';

/**
 * Les règles du chemin des nombres, avec des niveaux pour la fin de grande section : jamais plus de
 * 10, et le premier nombre toujours écrit. Seul le niveau difficile peut commencer après 1.
 */
export const MARCHES: typeof CHEMIN = {
  ...CHEMIN,
  niveaux: [
    { nom: 'Facile (de 1 à 5)', max: 5, longueur: 5, premierVisible: true },
    { nom: 'Moyen (de 1 à 8)', max: 8, longueur: 8, premierVisible: true },
    { nom: "Difficile (6 nombres, jusqu'à 10)", max: 10, longueur: 6, premierVisible: true },
  ],
};
