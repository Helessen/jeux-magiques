/** Réussites de suite, du premier coup, avant de passer au niveau supérieur. */
export const REUSSITES_POUR_MONTER = 3;
/** Questions ratées de suite avant de revenir au niveau inférieur. */
export const ECHECS_POUR_DESCENDRE = 2;

/** Suit les réussites de l'enfant et choisit le niveau. Un niveau est désigné par sa position. */
export class NiveauAdaptatif {
  private reussites = 0;
  private echecs = 0;

  constructor(
    private position: number,
    private readonly nbNiveaux: number,
    private readonly reussitesPourMonter = REUSSITES_POUR_MONTER,
  ) {}

  get niveau(): number {
    return this.position;
  }

  /** Une question est réussie si elle est trouvée du premier coup. */
  noter(reussie: boolean): void {
    this.reussites = reussie ? this.reussites + 1 : 0;
    this.echecs = reussie ? 0 : this.echecs + 1;
    if (this.reussites >= this.reussitesPourMonter) this.changer(1);
    else if (this.echecs >= ECHECS_POUR_DESCENDRE) this.changer(-1);
  }

  /** Repart de zéro à chaque changement : l'enfant a le temps de découvrir le nouveau niveau. */
  private changer(decalage: number): void {
    this.position = Math.min(Math.max(this.position + decalage, 0), this.nbNiveaux - 1);
    this.reussites = 0;
    this.echecs = 0;
  }
}
