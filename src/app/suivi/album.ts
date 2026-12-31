import { memeJour } from './dates';
import { estFinie, Seance } from './seance';

/** Une page de l'album : quinze autocollants sur un même thème. */
export interface PageAlbum {
  titre: string;
  autocollants: readonly string[];
}

const page = (titre: string, autocollants: string): PageAlbum => ({
  titre,
  autocollants: autocollants.split(' '),
});

/** Les autocollants se gagnent dans cet ordre, un par jeu et par jour. */
export const PAGES: readonly PageAlbum[] = [
  page('La ferme', '🐥 🐷 🐮 🐴 🐑 🐐 🐰 🐶 🐱 🐭 🦆 🐓 🦃 🚜 🌻'),
  page('La savane', '🦁 🐃 🐘 🦒 🦓 🐵 🐆 🦏 🦛 🐊 🐍 🦎 🦅 🦩 🌍'),
  page('La mer', '🐠 🐙 🐬 🐳 🦀 🦞 🦈 🐡 🦐 🐚 🦑 🐧 ⛵ ⚓ 🌊'),
  page('Le jardin', '🐞 🦋 🐝 🐌 🐛 🐜 🐸 🦔 🌷 🌹 🌸 🌼 🍀 🌳 🌈'),
  page('Les gourmandises', '🍓 🍉 🍒 🍌 🍍 🥝 🍦 🍩 🍪 🧁 🎂 🍭 🍫 🍿 🥞'),
  page('En route', '🚗 🚌 🚒 🚓 🚑 🚚 🚲 🛵 🚂 🚁 🛶 🚀 ✈️ 🚦 🚢'),
  page('Les contes', '🦄 🐉 🧚 🧜 🧙 👸 🤴 🏰 👑 🔮 🗝️ 💎 🧞 🦉 ✨'),
  page('La fête', '🎉 🎁 🎈 🎸 🥁 🎺 🎹 🎪 🤹 🤡 🎡 🎆 🏆 🥇 🌟'),
];

const PAR_PAGE = PAGES[0].autocollants.length;
const TOUS = PAGES.flatMap(({ autocollants }) => autocollants);

/** Avant cette date, chaque partie finie donnait un autocollant : ceux-là restent acquis. */
const DEBUT_REGLE = Date.UTC(2026, 11, 26, 14, 30);

/** Le nième autocollant. L'album plein, on recommence au début. */
export const niemeAutocollant = (n: number): string => TOUS[(n - 1) % TOUS.length];

/**
 * Les parties qui donnent un autocollant, dans l'ordre : la première partie finie de chaque jeu,
 * chaque jour. Rejouer reste possible, mais c'est en changeant de jeu que l'album se remplit.
 */
export const partiesRecompensees = (seances: readonly Seance[]): Seance[] =>
  seances
    .filter(estFinie)
    .sort((a, b) => a.debut - b.debut)
    .filter(
      (partie, i, finies) =>
        partie.debut < DEBUT_REGLE ||
        !finies
          .slice(0, i)
          .some(
            (s) =>
              s.exercice === partie.exercice && memeJour(new Date(s.debut), new Date(partie.debut)),
          ),
    );

/** L'autocollant gagné par cette partie, ou null si ce jeu en a déjà donné un le même jour. */
export const autocollantDe = (debut: number, seances: readonly Seance[]): string | null => {
  const rang = partiesRecompensees(seances).findIndex((s) => s.debut === debut);
  return rang < 0 ? null : niemeAutocollant(rang + 1);
};

/** Les autocollants gagnés ce jour-là, par identifiant de jeu. */
export const autocollantsDuJour = (seances: readonly Seance[], jour: Date): Map<string, string> =>
  new Map(
    partiesRecompensees(seances)
      .map((partie, i) => ({ partie, autocollant: niemeAutocollant(i + 1) }))
      .filter(({ partie }) => memeJour(new Date(partie.debut), jour))
      .map(({ partie, autocollant }) => [partie.exercice, autocollant]),
  );

/** Une case de l'album. */
export interface Case {
  /** Null tant que l'autocollant n'est pas gagné. */
  emoji: string | null;
  /** Les parties qui l'ont fait gagner : une seule, ou plusieurs quand l'album a été rempli. */
  parties: Seance[];
}

export interface Album {
  nbGagnes: number;
  /** Une liste de cases par page, dans l'ordre de PAGES. */
  pages: Case[][];
  /** La page du dernier autocollant gagné. */
  pageCourante: number;
}

/**
 * Rien n'est enregistré en plus : l'album se déduit des parties jouées. Celles d'avant l'arrivée de
 * l'album comptent donc aussi.
 */
export const composerAlbum = (seances: readonly Seance[]): Album => {
  const gagnantes = partiesRecompensees(seances);
  const cases = TOUS.map((emoji, position): Case => {
    const parties = gagnantes.filter((_, i) => i % TOUS.length === position);
    return { emoji: parties.length > 0 ? emoji : null, parties };
  });
  return {
    nbGagnes: gagnantes.length,
    pages: PAGES.map((_, i) => cases.slice(i * PAR_PAGE, (i + 1) * PAR_PAGE)),
    pageCourante: Math.floor(((Math.max(gagnantes.length, 1) - 1) % TOUS.length) / PAR_PAGE),
  };
};
