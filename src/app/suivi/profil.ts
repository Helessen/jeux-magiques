import { Classe } from '../moteur/classe';

/** Un enfant qui joue. Ses résultats et son planning sont rangés sous son identifiant. */
export interface Profil {
  id: string;
  prenom: string;
  /** Facultatif, pour distinguer deux enfants qui portent le même prénom. */
  nom?: string;
  /** L'image qui aide un enfant à se reconnaître, même s'il ne lit pas encore. */
  emoji: string;
  /** L'identifiant de son groupe, si les enfants sont séparés en groupes. */
  groupe?: string;
  /** Sans classe, le menu ne met aucun jeu en avant. */
  classe?: Classe;
  /** Les jours où des jeux sont prévus, les autres jeux attendent qu'ils soient terminés. */
  seulementPrevus?: boolean;
  /** Le jeu du château n'apparaît au menu que si l'adulte l'a activé. */
  chateau?: boolean;
}

/** Assez pour que chaque élève d'une classe ait la sienne. Les premières sont données d'office. */
export const AVATARS: readonly string[] = [
  '🐱 🐶 🦁 🐸 🐼 🦊 🐰 🐻 🐨 🐯 🐮 🐷 🐵 🐔 🐧 🦉',
  '🦄 🐝 🦋 🐢 🐙 🐬 🐳 🐘 🦒 🦓 🐿️ 🦔 🐊 🐞 🐌 🦖',
  '🐭 🐹 🐴 🐺 🦝 🦌 🐑 🦘 🦥 🦦 🦛 🦏 🐪 🦜 🦚 🦩',
  '🦆 🐠 🦈 🦀 🚀 🚂 🚁 ⚽ 🎈 🎸 🌈 ⭐ 🌻 🍓 🍉 🤖',
].flatMap((ligne) => ligne.split(' '));

export const LONGUEUR_PRENOM = 16;
export const LONGUEUR_NOM = 30;

/** Utilisé si le navigateur refuse d'enregistrer : l'enfant peut quand même jouer. */
export const INVITE: Profil = { id: 'invite', prenom: 'Invité', emoji: '🙂' };

/** Des lettres, des tirets, des apostrophes et des espaces, sans espaces inutiles. Sinon null. */
const lireMots = (saisie: string, longueur: number): string | null => {
  const mots = saisie.normalize('NFC').replace(/’/g, "'").replace(/\s+/g, ' ').trim();
  return /^\p{L}+(?:[ '-]\p{L}+)*$/u.test(mots) && mots.length <= longueur ? mots : null;
};

/** Le prénom, ou null s'il ne convient pas : l'enfant l'écrit lettre par lettre dans un jeu. */
export const lirePrenom = (saisie: string): string | null => lireMots(saisie, LONGUEUR_PRENOM);

/** Le nom de famille, undefined s'il est laissé vide, ou null s'il ne convient pas. */
export const lireNom = (saisie: string): string | null | undefined =>
  saisie.trim() ? lireMots(saisie, LONGUEUR_NOM) : undefined;

/** Pour les adultes : le prénom, suivi du nom s'il est connu. */
export const nomComplet = ({ prenom, nom }: Profil): string => (nom ? `${prenom} ${nom}` : prenom);

/**
 * Pour les enfants : le prénom seul. Si un autre joueur a le même, l'initiale du nom s'ajoute, ou le
 * nom entier quand l'initiale ne suffit pas.
 */
export const nomAffiche = (profil: Profil, joueurs: readonly Profil[]): string => {
  const memes = (a: string, b: string) => a.localeCompare(b, 'fr', { sensitivity: 'base' }) === 0;
  const homonymes = joueurs.filter((p) => p.id !== profil.id && memes(p.prenom, profil.prenom));
  if (homonymes.length === 0 || !profil.nom) return profil.prenom;
  const initiale = profil.nom[0].toUpperCase();
  return homonymes.some((p) => p.nom && memes(p.nom[0], initiale))
    ? nomComplet(profil)
    : `${profil.prenom} ${initiale}.`;
};

/** La première émoticône que personne n'a encore. */
export const avatarLibre = (profils: readonly Profil[]): string =>
  AVATARS.find((avatar) => profils.every((p) => p.emoji !== avatar)) ??
  AVATARS[profils.length % AVATARS.length];

export const trierProfils = (profils: readonly Profil[]): Profil[] =>
  [...profils].sort(
    (a, b) =>
      a.prenom.localeCompare(b.prenom, 'fr') || (a.nom ?? '').localeCompare(b.nom ?? '', 'fr'),
  );
