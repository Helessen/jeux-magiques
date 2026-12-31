import { Personnage } from './personnage';

/** 0 : facile, 1 : moyen, 2 : difficile. Chaque épreuve dit ce que cela change pour elle. */
export type Difficulte = 0 | 1 | 2;

export const CHAPITRES = [
  { rang: 1, titre: 'Les remparts' },
  { rang: 2, titre: 'La cour et la tour' },
  { rang: 3, titre: 'Le donjon' },
] as const;

/** Les étapes de l'assaut, dans l'ordre de l'histoire. Leurs écrans sont dans epreuves.ts. */
export const ETAPES = [
  { id: 'prenom', titre: "À l'attaque !", emoji: '📣', chapitre: 1 },
  { id: 'archers', titre: 'Les archers', emoji: '🏹', chapitre: 1 },
  { id: 'herse', titre: 'La herse', emoji: '🐏', chapitre: 1 },
  { id: 'cour', titre: 'Les dalles piégées', emoji: '🟦', chapitre: 2 },
  { id: 'porte', titre: 'La porte du donjon', emoji: '🚪', chapitre: 2 },
  { id: 'marches', titre: 'Les marches de la tour', emoji: '🪜', chapitre: 2 },
  { id: 'passages', titre: 'Les passages secrets', emoji: '🖼️', chapitre: 3 },
  { id: 'chef', titre: 'Le chef des méchants', emoji: '⚔️', chapitre: 3 },
  { id: 'princesse', titre: 'La princesse', emoji: '👸', chapitre: 3 },
] as const;
export type IdEpreuve = (typeof ETAPES)[number]['id'];

/** Ce que l'adulte pourra lire : une ligne par lettre, par mot ou par prénom. */
export interface Resultat {
  notion: string;
  erreurs: number;
  aide: boolean;
}

/** Ce qui est gardé sur l'appareil pour reprendre l'histoire où l'enfant s'est arrêté. */
export interface SauvegardeChateau {
  personnage: Personnage;
  difficulte: Difficulte;
  /** Le nombre d'épreuves gagnées. */
  atteinte: number;
  resultats: Record<string, readonly Resultat[]>;
}
