import {
  debutDuJour,
  ecrireDuree,
  ecrireJour,
  ecrireJourCourt,
  ecrireMois,
  positionDansSemaine,
} from './dates';
import { Seance } from './seance';
import { compter } from './statistiques';

export interface Periode {
  nom: string;
  /** Nombre de jours, aujourd'hui compris, ou null pour tout l'historique. */
  jours: number | null;
}

/** Une colonne représente un jour. Sur une longue période, elle réunit une semaine ou un mois. */
export type Pas = 'jour' | 'semaine' | 'mois';

export interface Colonne {
  debut: Date;
  parties: number;
  /** En millisecondes. */
  duree: number;
}

export interface TempsDeJeu {
  pas: Pas;
  colonnes: Colonne[];
  /** Le nombre de colonnes où l'enfant a joué. */
  jouees: number;
  /** Le temps moyen de ces colonnes : un jour sans jeu ne la fait pas baisser. */
  moyenne: number;
  /** Les repères de l'axe vertical, en millisecondes. Le dernier est le haut du graphique. */
  graduations: number[];
}

const MINUTE = 60_000;
const COLONNES_MAX = 31;
/** Des écarts faciles à lire, en minutes. */
const ECARTS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
const GRADUATIONS_MAX = 4;

const DEBUTS: Record<Pas, (date: Date) => Date> = {
  jour: (date) => debutDuJour(date),
  semaine: (date) => debutDuJour(date, -positionDansSemaine(date)),
  mois: (date) => new Date(date.getFullYear(), date.getMonth(), 1),
};

const SUIVANTS: Record<Pas, (debut: Date) => Date> = {
  jour: (debut) => debutDuJour(debut, 1),
  semaine: (debut) => debutDuJour(debut, 7),
  mois: (debut) => new Date(debut.getFullYear(), debut.getMonth() + 1, 1),
};

/** Tous les débuts de colonne entre deux dates, même ceux sans activité. */
const decouper = (pas: Pas, premier: Date, dernier: Date): Date[] => {
  const debuts: Date[] = [];
  for (let d = DEBUTS[pas](premier); d <= dernier; d = SUIVANTS[pas](d)) debuts.push(d);
  return debuts;
};

const graduer = (maximum: number): number[] => {
  const minutes = maximum / MINUTE;
  const ecart =
    ECARTS.find((e) => minutes / e <= GRADUATIONS_MAX) ?? Math.ceil(minutes / GRADUATIONS_MAX);
  const nombre = Math.max(1, Math.ceil(minutes / ecart));
  return Array.from({ length: nombre + 1 }, (_, i) => i * ecart * MINUTE);
};

/** Le temps de jeu, colonne par colonne. Les parties reçues sont déjà celles de la période. */
export const compterTemps = (
  seances: readonly Seance[],
  { jours }: Periode,
  aujourdHui = new Date(),
): TempsDeJeu => {
  const premier =
    jours === null
      ? new Date(Math.min(aujourdHui.getTime(), ...seances.map((s) => s.debut)))
      : debutDuJour(aujourdHui, 1 - jours);
  const pas =
    (['jour', 'semaine'] as const).find(
      (p) => decouper(p, premier, aujourdHui).length <= COLONNES_MAX,
    ) ?? 'mois';

  const parDebut = new Map<number, Seance[]>();
  for (const seance of seances) {
    const cle = DEBUTS[pas](new Date(seance.debut)).getTime();
    parDebut.set(cle, [...(parDebut.get(cle) ?? []), seance]);
  }
  const colonnes = decouper(pas, premier, aujourdHui).map((debut) => {
    const groupe = parDebut.get(debut.getTime()) ?? [];
    return { debut, parties: groupe.length, duree: compter(groupe).duree };
  });
  const jouees = colonnes.filter((c) => c.parties > 0).length;
  const total = colonnes.reduce((somme, c) => somme + c.duree, 0);
  return {
    pas,
    colonnes,
    jouees,
    moyenne: jouees === 0 ? 0 : total / jouees,
    graduations: graduer(Math.max(0, ...colonnes.map((c) => c.duree))),
  };
};

const formatJourSemaine = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric' });
const formatMoisCourt = new Intl.DateTimeFormat('fr-FR', { month: 'short', year: '2-digit' });

/** « sam. 26 » s'il y a de la place, « 26/12 » sinon. */
export const etiqueter = ({ pas, colonnes }: TempsDeJeu, { debut }: Colonne): string => {
  if (pas === 'mois') return formatMoisCourt.format(debut);
  return colonnes.length <= 7 && pas === 'jour'
    ? formatJourSemaine.format(debut)
    : ecrireJourCourt(debut);
};

/** Sous l'axe, une date sur cinq suffit quand il y a beaucoup de colonnes. La dernière y est. */
export const estEtiquetee = ({ colonnes }: TempsDeJeu, position: number): boolean =>
  colonnes.length <= 10 || (colonnes.length - 1 - position) % 5 === 0;

export const TITRES: Record<Pas, string> = {
  jour: 'Temps de jeu par jour',
  semaine: 'Temps de jeu par semaine',
  mois: 'Temps de jeu par mois',
};

/** « A joué 5 jours sur 7. » */
export const resumerRegularite = ({ pas, colonnes, jouees }: TempsDeJeu): string => {
  const nom = pas === 'mois' || jouees < 2 ? pas : `${pas}s`;
  return `A joué ${jouees} ${nom} sur ${colonnes.length}.`;
};

/** « Moyenne des jours joués : 12 min » */
export const legendeMoyenne = ({ pas, moyenne }: TempsDeJeu): string => {
  const nom = { jour: 'jours joués', semaine: 'semaines jouées', mois: 'mois joués' }[pas];
  return `Moyenne des ${nom} : ${ecrireDuree(moyenne)}`;
};

/** Le nom complet d'une colonne : « semaine du 21/12 ». */
export const nommerColonne = (pas: Pas, debut: Date): string => {
  if (pas === 'jour') return ecrireJour(debut);
  return pas === 'mois' ? ecrireMois(debut) : `semaine du ${ecrireJourCourt(debut)}`;
};
