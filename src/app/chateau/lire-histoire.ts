import { ETAPES, SauvegardeChateau } from './histoire';
import { CHEVEUX, COIFFURES, EMBLEMES, PEAUX, TENUES, YEUX } from './personnage';

const estObjet = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const estEntier = (v: unknown, max: number): v is number =>
  Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;

/** Ce que l'enfant peut choisir : un rang trop grand ferait planter le dessin. */
const CHOIX = {
  peau: PEAUX,
  coiffure: COIFFURES,
  cheveux: CHEVEUX,
  yeux: YEUX,
  tenue: TENUES,
  embleme: EMBLEMES,
  bouclier: TENUES,
} as const;

/** Relit une histoire venue d'un fichier. Null si elle est abîmée : elle ne vaut pas un échec. */
export const lireHistoire = (lu: unknown): SauvegardeChateau | null => {
  if (!estObjet(lu) || !estObjet(lu['personnage']) || !estObjet(lu['resultats'])) return null;
  const { personnage, resultats } = lu as {
    personnage: Record<string, unknown>;
    resultats: object;
  };
  const valide =
    estEntier(lu['difficulte'], 2) &&
    estEntier(lu['atteinte'], ETAPES.length) &&
    typeof personnage['lunettes'] === 'boolean' &&
    Object.entries(CHOIX).every(([nom, liste]) => estEntier(personnage[nom], liste.length - 1)) &&
    Object.values(resultats).every(
      (liste) =>
        Array.isArray(liste) &&
        liste.every(
          (r) => estObjet(r) && typeof r['notion'] === 'string' && Number.isFinite(r['erreurs']),
        ),
    );
  return valide ? (lu as unknown as SauvegardeChateau) : null;
};
