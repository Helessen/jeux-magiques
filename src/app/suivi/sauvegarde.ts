import { SauvegardeChateau } from '../chateau/histoire';
import { lireHistoire } from '../chateau/lire-histoire';
import { CLASSES } from '../moteur/classe';
import { ErreurSauvegarde } from './coffre';
import { estPassee, Groupe, lireNomGroupe } from './groupe';
import { lireJour } from './dates';
import { derniereVersion, lireTexteNote, Note } from './note';
import { Planning } from './planning';
import { AVATARS, lireNom, lirePrenom, nomComplet, Profil } from './profil';
import { Seance } from './seance';

export interface EnfantSauve {
  profil: Profil;
  planning: Planning;
  seances: Seance[];
  notes: Note[];
  /** Son histoire dans le jeu du château, s'il l'a commencée. */
  chateau?: SauvegardeChateau;
}

/** Ce que contient un fichier exporté : un groupe entier, ou quelques enfants sans groupe. */
export interface Sauvegarde {
  /** Le moment de l'export, en millisecondes. */
  date: number;
  groupe?: Groupe;
  enfants: EnfantSauve[];
}

/** Ce qui est déjà enregistré sur l'appareil. */
export interface Existant {
  groupes: readonly Groupe[];
  profils: readonly Profil[];
  seances: readonly Seance[];
  notes: readonly Note[];
  plannings: ReadonlyMap<string, Planning>;
  chateaux: ReadonlyMap<string, SauvegardeChateau>;
}

/** Ce qu'il faut écrire dans la base. Rien n'est jamais supprimé. */
export interface Ajouts {
  groupes: Groupe[];
  profils: Profil[];
  plannings: Map<string, Planning>;
  chateaux: Map<string, SauvegardeChateau>;
  seances: Seance[];
  notes: Note[];
}

/** Donné aux enfants de l'appareil qui n'avaient pas de groupe, quand un groupe arrive. */
export const AUTRES_ENFANTS = 'Autres enfants';

type Inconnu = Record<string, unknown>;
const estObjet = (v: unknown): v is Inconnu => typeof v === 'object' && v !== null;
const estTexte = (v: unknown): v is string => typeof v === 'string' && v !== '';
const estNombre = (v: unknown): v is number => Number.isFinite(v);

const verifier: (condition: unknown) => asserts condition = (condition) => {
  if (!condition) throw new ErreurSauvegarde('Le contenu de ce fichier est incomplet ou abîmé.');
};

const lireGroupe = (lu: unknown): Groupe => {
  verifier(estObjet(lu) && estTexte(lu['id']) && estTexte(lu['nom']));
  const nom = lireNomGroupe(lu['nom'], []);
  verifier(nom);
  const expiration = lireJour(String(lu['expiration'] ?? ''));
  return { id: lu['id'], nom, ...(expiration && { expiration }) };
};

const lireProfil = (lu: unknown): Profil => {
  verifier(estObjet(lu) && estTexte(lu['id']) && estTexte(lu['prenom']));
  const prenom = lirePrenom(lu['prenom']);
  verifier(prenom);
  const nom = lireNom(String(lu['nom'] ?? ''));
  const classe = CLASSES.find((c) => c.id === lu['classe'])?.id;
  return {
    id: lu['id'],
    prenom,
    emoji: AVATARS.find((a) => a === lu['emoji']) ?? AVATARS[0],
    ...(nom && { nom }),
    ...(classe && { classe }),
    ...(lu['seulementPrevus'] === true && { seulementPrevus: true }),
    ...(lu['chateau'] === true && { chateau: true }),
  };
};

const lirePlanning = (lu: unknown): Planning => {
  verifier(Array.isArray(lu) && lu.length === 7);
  verifier(lu.every((jeux) => Array.isArray(jeux) && jeux.every(estTexte)));
  return lu as Planning;
};

const lireSeance = (lu: unknown): Seance => {
  verifier(
    estObjet(lu) &&
      estNombre(lu['debut']) &&
      estTexte(lu['exercice']) &&
      (lu['mode'] === null || typeof lu['mode'] === 'string') &&
      typeof lu['niveau'] === 'string' &&
      estNombre(lu['nbQuestions']) &&
      Array.isArray(lu['resultats']) &&
      lu['resultats'].every(
        (r) =>
          estObjet(r) &&
          typeof r['notion'] === 'string' &&
          estNombre(r['erreurs']) &&
          estNombre(r['duree']),
      ),
  );
  return lu as unknown as Seance;
};

const lireNote = (lu: unknown): Note => {
  verifier(estObjet(lu) && estTexte(lu['id']) && estTexte(lu['profil']) && estNombre(lu['creee']));
  const [date, texte] = [lireJour(String(lu['date'])), lireTexteNote(String(lu['texte'] ?? ''))];
  verifier(date && texte);
  const { id, profil, creee, modifiee } = lu as unknown as Note;
  return { id, profil, date, texte, creee, ...(estNombre(modifiee) && { modifiee }) };
};

/** Vérifie tout avant d'accepter : un fichier incomplet ne doit pas abîmer les données présentes. */
export const lireSauvegarde = (texte: string): Sauvegarde => {
  const lu: unknown = JSON.parse(texte);
  verifier(estObjet(lu) && estNombre(lu['date']) && Array.isArray(lu['enfants']));
  return {
    date: lu['date'],
    ...(lu['groupe'] !== undefined && { groupe: lireGroupe(lu['groupe']) }),
    enfants: lu['enfants'].map((enfant: unknown) => {
      verifier(estObjet(enfant) && Array.isArray(enfant['seances']));
      // Absentes des fichiers exportés avant l'arrivée des notes
      const notes = enfant['notes'] ?? [];
      verifier(Array.isArray(notes));
      const chateau = lireHistoire(enfant['chateau']);
      return {
        profil: lireProfil(enfant['profil']),
        planning: lirePlanning(enfant['planning']),
        seances: enfant['seances'].map(lireSeance),
        notes: notes.map(lireNote),
        ...(chateau && { chateau }),
      };
    }),
  };
};

const memeTexte = (a: string, b: string) => a.localeCompare(b, 'fr', { sensitivity: 'base' }) === 0;

/** Le groupe de l'appareil où ira celui du fichier, s'il existe déjà. */
export const groupeCorrespondant = (
  { groupe }: Sauvegarde,
  groupes: readonly Groupe[],
): Groupe | undefined =>
  groupe &&
  (groupes.find((g) => g.id === groupe.id) ?? groupes.find((g) => memeTexte(g.nom, groupe.nom)));

/**
 * Les enfants du fichier qui ont le même nom qu'un seul enfant du groupe où ils vont arriver, alors
 * que ce sont deux fiches différentes. Rien ne dit que c'est la même personne : le parent décide.
 */
export const homonymes = (
  sauvegarde: Sauvegarde,
  { groupes, profils }: Pick<Existant, 'groupes' | 'profils'>,
  destination: Groupe | undefined,
): Map<string, Profil> => {
  const cible = sauvegarde.groupe ? groupeCorrespondant(sauvegarde, groupes) : destination;
  const connus = new Set(profils.map((p) => p.id));
  const voisins = profils.filter((p) => p.groupe === undefined || p.groupe === cible?.id);
  const memeNom = (a: Profil, b: Profil) => memeTexte(nomComplet(a), nomComplet(b));
  const duFichier = sauvegarde.enfants.map((e) => e.profil);
  const paires = new Map<string, Profil>();
  for (const profil of duFichier) {
    if (connus.has(profil.id)) continue;
    const candidats = voisins.filter(
      (p) => memeNom(p, profil) && !duFichier.some((autre) => autre.id === p.id),
    );
    // Deux Tom d'un côté ou de l'autre : impossible de savoir lesquels vont ensemble
    const seul = duFichier.filter((autre) => memeNom(autre, profil)).length === 1;
    if (candidats.length === 1 && seul) paires.set(profil.id, candidats[0]);
  }
  return paires;
};

/**
 * Prépare l'import. Un enfant déjà présent garde sa fiche et son planning : seules les parties et les
 * notes qui manquent sont ajoutées, et une note modifiée depuis est mise à jour. Importer deux fois le même fichier ne change donc rien.
 */
export const preparerImport = (
  sauvegarde: Sauvegarde,
  existant: Existant,
  options: {
    /** Où ranger des enfants exportés sans groupe. */
    destination?: Groupe;
    /** Les enfants à réunir avec une fiche de l'appareil : identifiant du fichier, puis fiche. */
    reunis?: ReadonlyMap<string, Profil>;
    maintenant: Date;
    creerId: () => string;
  },
): Ajouts => {
  const ajouts: Ajouts = {
    groupes: [],
    profils: [],
    plannings: new Map(),
    chateaux: new Map(),
    seances: [],
    notes: [],
  };

  let groupe = sauvegarde.groupe
    ? groupeCorrespondant(sauvegarde, existant.groupes)
    : options.destination;
  if (sauvegarde.groupe && !groupe) {
    const { expiration, ...reste } = sauvegarde.groupe;
    // Une date déjà passée effacerait le groupe aussitôt importé
    const garder = expiration && !estPassee(expiration, options.maintenant);
    groupe = { ...reste, ...(garder && { expiration }) };
    ajouts.groupes.push(groupe);
  }

  const parDebut = new Map(existant.seances.map((s) => [s.debut, s]));
  const parId = new Map(existant.notes.map((n) => [n.id, n]));
  const modifies = new Map<string, Profil>();
  for (const { profil, planning, seances, notes, chateau } of sauvegarde.enfants) {
    const present =
      existant.profils.find((p) => p.id === profil.id) ?? options.reunis?.get(profil.id);
    const { id } = present ?? profil;
    if (!present) ajouts.profils.push({ ...profil, ...(groupe && { groupe: groupe.id }) });
    else if (!present.groupe && groupe) modifies.set(id, { ...present, groupe: groupe.id });

    const actuel = existant.plannings.get(id);
    if (!actuel?.some((jeux) => jeux.length > 0)) ajouts.plannings.set(id, planning);

    // L'histoire la plus avancée est gardée
    if (chateau && chateau.atteinte > (existant.chateaux.get(id)?.atteinte ?? -1)) {
      ajouts.chateaux.set(id, chateau);
    }

    for (const seance of seances) {
      let debut = seance.debut;
      // Le début sert d'identifiant : deux enfants peuvent avoir commencé à la même milliseconde
      while (parDebut.has(debut) && parDebut.get(debut)!.profil !== id) debut++;
      const deja = parDebut.get(debut);
      if (deja && deja.resultats.length >= seance.resultats.length) continue;
      const ajoutee = { ...seance, debut, profil: id };
      parDebut.set(debut, ajoutee);
      ajouts.seances.push(ajoutee);
    }

    for (const note of notes) {
      const deja = parId.get(note.id);
      if (deja && (deja.profil !== id || derniereVersion(deja) >= derniereVersion(note))) continue;
      const ajoutee = { ...note, profil: id };
      parId.set(note.id, ajoutee);
      ajouts.notes.push(ajoutee);
    }
  }
  ajouts.profils.push(...modifies.values());

  // Dès qu'il y a un groupe, chaque enfant doit en avoir un pour rester visible
  const oublies = groupe ? existant.profils.filter((p) => !p.groupe && !modifies.has(p.id)) : [];
  if (oublies.length > 0) {
    let nom = AUTRES_ENFANTS;
    const pris = [...existant.groupes, ...ajouts.groupes];
    for (let n = 2; lireNomGroupe(nom, pris) === null; n++) nom = `${AUTRES_ENFANTS} ${n}`;
    const autres: Groupe = { id: options.creerId(), nom };
    ajouts.groupes.push(autres);
    ajouts.profils.push(...oublies.map((p) => ({ ...p, groupe: autres.id })));
  }
  return ajouts;
};
