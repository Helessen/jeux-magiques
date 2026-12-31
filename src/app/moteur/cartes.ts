/** Ce que l'enfant doit regarder avant de choisir : une image, ou une lettre. */
export interface Modele {
  texte: string;
  image: boolean;
}

export interface Carte {
  /** Ce qui est écrit ou dessiné sur la carte. */
  affichage: string;
}

/** Une question à laquelle on répond en choisissant une carte. Plusieurs jeux la partagent. */
export interface QuestionCartes<C extends Carte = Carte> {
  modele: Modele | null;
  cartes: C[];
  bonne: C;
  /** Vrai si les cartes montrent des images, faux si elles montrent des lettres. */
  images: boolean;
}
