export const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

/** 0 pour lundi, 6 pour dimanche. JavaScript, lui, commence la semaine le dimanche. */
export const positionDansSemaine = (date: Date): number => (date.getDay() + 6) % 7;

export const memeJour = (a: Date, b: Date): boolean => a.toDateString() === b.toDateString();

/** Minuit, le même jour ou décalé de quelques jours. */
export const debutDuJour = (date: Date, decalage = 0): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + decalage);

/** Un jour sans heure, « 2027-08-31 » : le format des cases de date du navigateur. */
export const versJour = (date: Date): string =>
  [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');

/** Le début du jour écrit « 2027-08-31 », à l'heure de l'appareil. */
export const depuisJour = (jour: string): Date => {
  const [annee, mois, numero] = jour.split('-').map(Number);
  return new Date(annee, mois - 1, numero);
};

/** Le jour saisi, ou null s'il est vide ou n'existe pas, comme le 31 février. */
export const lireJour = (saisie: string): string | null =>
  /^\d{4}-\d{2}-\d{2}$/.test(saisie) && versJour(depuisJour(saisie)) === saisie ? saisie : null;

/** Les semaines entières qui couvrent un mois, du lundi au dimanche. */
export const semainesDuMois = (mois: Date): Date[][] => {
  const premier = new Date(mois.getFullYear(), mois.getMonth(), 1);
  const semaines: Date[][] = [];
  let lundi = debutDuJour(premier, -positionDansSemaine(premier));
  do {
    semaines.push(JOURS.map((_, i) => debutDuJour(lundi, i)));
    lundi = debutDuJour(lundi, 7);
  } while (lundi.getMonth() === mois.getMonth());
  return semaines;
};

const formatJour = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const formatDate = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' });
const formatJourCourt = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit' });
const formatMois = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });
const formatHeure = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' });

/** « 24/12 » */
export const ecrireJourCourt = (date: Date): string => formatJourCourt.format(date);
export const ecrireJour = (date: Date): string => formatJour.format(date);
/** « 31 août 2027 » */
export const ecrireDate = (date: Date): string => formatDate.format(date);
export const ecrireMois = (date: Date): string => formatMois.format(date);
export const ecrireHeure = (date: Date): string => formatHeure.format(date);

/** « 12 min », « 1 h 05 », ou « moins d'1 min ». */
export const ecrireDuree = (ms: number): string => {
  const minutes = Math.round(ms / 60_000);
  if (minutes < 1) return "moins d'1 min";
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
};
