/** Un dessin coloré : une forme, ou une tache de peinture. */
export interface Figure {
  /** Ce que dit un lecteur d'écran. */
  nom: string;
  /** Au format SVG, dans un carré de 100 sur 100. */
  contour: string;
  couleur: string;
  /** En degrés. */
  angle?: number;
  /** 1 pour la taille normale. */
  taille?: number;
}

/** Une question à laquelle on répond en choisissant un dessin. */
export interface QuestionFigures<F extends Figure = Figure> {
  /** Ce qu'il faut regarder avant de choisir : une image, un dessin, ou rien si tout est dit. */
  modele: string | F | null;
  cartes: F[];
  bonne: F;
}
