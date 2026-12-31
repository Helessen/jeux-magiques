import { Resultat } from '../moteur/partie';

export interface ResultatSeance extends Resultat {
  /** Temps passé sur la question, en millisecondes. */
  duree: number;
}

/** Une partie jouée, telle qu'elle est enregistrée sur l'appareil. */
export interface Seance {
  /** Date de début, en millisecondes. Sert aussi d'identifiant. */
  debut: number;
  /** L'enfant qui a joué. Absent des parties enregistrées avant l'arrivée des profils. */
  profil?: string;
  exercice: string;
  /** Le mode choisi, ou null si le jeu n'en a qu'un. */
  mode: string | null;
  /** Le dernier niveau atteint, si le niveau était automatique. */
  niveau: string;
  /** Absent des parties enregistrées avant l'arrivée du niveau automatique. */
  automatique?: boolean;
  nbQuestions: number;
  /** Un résultat par question trouvée : moins que nbQuestions si l'enfant a arrêté avant la fin. */
  resultats: ResultatSeance[];
}

/** Vrai si la partie a été jouée jusqu'au bout. */
export const estFinie = ({ resultats, nbQuestions }: Seance): boolean =>
  resultats.length === nbQuestions;
