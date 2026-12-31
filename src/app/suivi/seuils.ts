import type { Niveau } from '../moteur/exercice';

/** Les parts de questions trouvées du premier coup qui servent de repères. */
export interface Seuils {
  /** En dessous, le jeu est à travailler. */
  travailler: number;
  /** À partir de là, l'enfant est à l'aise. */
  aisance: number;
}

export type Saison = 'automne' | 'hiver' | 'printemps';

/** Les repères de toute l'année scolaire. L'adulte peut les modifier. */
export interface Reperes extends Record<Saison, Seuils> {
  /** Des premiers essais aussi peu réussis : mieux vaut revoir la pratique avec l'enfant. */
  premiersEssais: number;
}

export const SAISONS: readonly { id: Saison; nom: string }[] = [
  { id: 'automne', nom: 'Septembre à décembre' },
  { id: 'hiver', nom: 'Janvier à mars' },
  { id: 'printemps', nom: 'Avril à août' },
];

/**
 * Ne pas réussir en début d'année est normal : les repères montent au fil de l'année scolaire, et
 * visent 80 % à la fin.
 */
export const REPERES_DE_BASE: Reperes = {
  automne: { travailler: 0.5, aisance: 0.7 },
  hiver: { travailler: 0.6, aisance: 0.75 },
  printemps: { travailler: 0.7, aisance: 0.8 },
  premiersEssais: 0.3,
};

/** Les mois de JavaScript commencent à 0 pour janvier. */
export const saisonDe = (date: Date): Saison => {
  const mois = date.getMonth();
  if (mois >= 8) return 'automne';
  return mois <= 2 ? 'hiver' : 'printemps';
};

export const seuilsDe = (date: Date, reperes = REPERES_DE_BASE): Seuils => reperes[saisonDe(date)];

/** Le premier jour de chaque saison, dans l'ordre de l'année civile. */
const DEBUTS: readonly { saison: Saison; mois: number }[] = [
  { saison: 'hiver', mois: 0 },
  { saison: 'printemps', mois: 3 },
  { saison: 'automne', mois: 8 },
];
/** L'adulte est prévenu un peu à l'avance. */
const JOURS_AVANT = 14;

/** Un changement de repères à expliquer à l'adulte. */
export interface Annonce {
  /** « 2027-hiver » : pour ne plus la montrer une fois lue. */
  id: string;
  debut: Date;
  /** Vrai si le changement n'a pas encore eu lieu. */
  avenir: boolean;
  avant: Seuils;
  apres: Seuils;
}

/** Le changement qui arrive dans les deux semaines, sinon le dernier. Null si rien ne change. */
export const annoncerChangement = (date: Date, reperes: Reperes): Annonce | null => {
  const limite = new Date(date.getFullYear(), date.getMonth(), date.getDate() + JOURS_AVANT);
  const { saison, mois } = DEBUTS.filter((d) => d.mois <= limite.getMonth()).at(-1)!;
  const debut = new Date(limite.getFullYear(), mois, 1);
  const avant = seuilsDe(new Date(limite.getFullYear(), mois, 0), reperes);
  const apres = reperes[saison];
  if (avant.travailler === apres.travailler && avant.aisance === apres.aisance) return null;
  return { id: `${debut.getFullYear()}-${saison}`, debut, avenir: debut > date, avant, apres };
};

/** Avec deux réponses possibles, on arrive à 50 % sans rien comprendre : il faut faire mieux. */
const MINIMUM_DEUX_CHOIX: Seuils = { travailler: 0.65, aisance: 0.75 };

export const seuilsDuNiveau = (base: Seuils, niveau: Niveau | undefined): Seuils =>
  niveau?.deuxChoix
    ? {
        travailler: Math.max(base.travailler, MINIMUM_DEUX_CHOIX.travailler),
        aisance: Math.max(base.aisance, MINIMUM_DEUX_CHOIX.aisance),
      }
    : base;

export const enPourcentage = (part: number): number => Math.round(part * 100);

/** L'explication donnée à l'adulte, à l'écran et dans le PDF. */
export const expliquerSeuils = (date: Date, reperes: Reperes): string => {
  const { travailler, aisance } = seuilsDe(date, reperes);
  const fin = reperes.printemps.aisance;
  const phrases = [
    `En ce moment, « à travailler » veut dire moins de ${enPourcentage(travailler)} % de réussite du premier coup, et « à l'aise » au moins ${enPourcentage(aisance)} %.`,
  ];
  if (fin > reperes.automne.aisance) {
    phrases.push(
      `Ces repères montent au fil de l'année scolaire, jusqu'à ${enPourcentage(fin)} % à partir d'avril.`,
    );
  }
  if (travailler < MINIMUM_DEUX_CHOIX.travailler || aisance < MINIMUM_DEUX_CHOIX.aisance) {
    phrases.push(
      "Ils sont plus hauts quand il n'y a que deux réponses possibles, car on peut réussir par hasard.",
    );
  }
  return phrases.join(' ');
};

/** « 65 » devient 0,65. Null si ce n'est pas un nombre entier de 0 à 100. */
const lirePourcentage = (saisie: string): number | null =>
  /^\d{1,3}$/.test(saisie.trim()) && Number(saisie) <= 100 ? Number(saisie) / 100 : null;

/** Les repères saisis par l'adulte, ou une phrase qui dit ce qu'il faut corriger. */
export const lireReperes = (
  saisie: Record<Saison, { travailler: string; aisance: string }> & { premiersEssais: string },
): Reperes | string => {
  const reperes = structuredClone(REPERES_DE_BASE);
  for (const { id, nom } of SAISONS) {
    const travailler = lirePourcentage(saisie[id].travailler);
    const aisance = lirePourcentage(saisie[id].aisance);
    if (travailler === null || aisance === null) return `${nom} : écris des nombres de 0 à 100.`;
    if (travailler >= aisance) {
      return `${nom} : « à l'aise » doit être plus haut que « à travailler ».`;
    }
    reperes[id] = { travailler, aisance };
  }
  const premiersEssais = lirePourcentage(saisie.premiersEssais);
  if (premiersEssais === null) return 'Premiers essais : écris un nombre de 0 à 100.';
  return { ...reperes, premiersEssais };
};
