import { debutDuJour, depuisJour, versJour } from './dates';

/** Une classe ou une année scolaire. Facultatif : une famille n'en a pas besoin. */
export interface Groupe {
  id: string;
  nom: string;
  /** Le jour où le groupe et ses enfants s'effacent, « 2027-08-31 ». Absent : jamais. */
  expiration?: string;
}

export const LONGUEUR_GROUPE = 24;

/** Le nom sans espaces inutiles, ou null s'il est vide, trop long ou déjà pris. */
export const lireNomGroupe = (saisie: string, autres: readonly Groupe[]): string | null => {
  const nom = saisie.replace(/\s+/g, ' ').trim();
  const pris = autres.some((g) => g.nom.toLowerCase() === nom.toLowerCase());
  return nom && nom.length <= LONGUEUR_GROUPE && !pris ? nom : null;
};

/** « 2026-2027 ». La nouvelle année commence en août, quand un enseignant prépare sa classe. */
const anneeScolaire = (debut: number): string => `${debut}-${debut + 1}`;

/** L'année en cours, ou la première des suivantes qui n'a pas encore de groupe. */
export const proposerNom = (groupes: readonly Groupe[], date: Date): string => {
  let debut = date.getMonth() >= 7 ? date.getFullYear() : date.getFullYear() - 1;
  while (lireNomGroupe(anneeScolaire(debut), groupes) === null) debut++;
  return anneeScolaire(debut);
};

/** Les années se suivent, et « CE1 » vient avant « CE2 ». */
export const trierGroupes = (groupes: readonly Groupe[]): Groupe[] =>
  [...groupes].sort((a, b) => a.nom.localeCompare(b.nom, 'fr', { numeric: true }));

/** La première date que l'on peut choisir : demain. */
export const premiereExpiration = (maintenant: Date): string =>
  versJour(debutDuJour(maintenant, 1));

/** Le nombre de jours qui restent : 1 la veille, 0 ou moins quand la date est arrivée. */
export const joursRestants = (expiration: string, maintenant: Date): number =>
  // Arrondi, car les jours de changement d'heure durent 23 ou 25 heures
  Math.round((depuisJour(expiration).getTime() - debutDuJour(maintenant).getTime()) / 86_400_000);

export const estPassee = (expiration: string, maintenant: Date): boolean =>
  joursRestants(expiration, maintenant) <= 0;

/** « demain » ou « dans 12 jours » */
export const ecrireDelai = (jours: number): string =>
  jours <= 1 ? 'demain' : `dans ${jours} jours`;
