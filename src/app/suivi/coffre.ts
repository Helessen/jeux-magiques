/**
 * Un coffre : un texte illisible sans son mot de passe. Le chiffrement est celui du navigateur
 * (Web Crypto), sans bibliothèque ni serveur.
 */
interface Coffre {
  format: typeof FORMAT;
  version: typeof VERSION;
  /** Le hasard ajouté au mot de passe : deux coffres au même mot de passe ont des clés différentes. */
  sel: string;
  /** Le point de départ du chiffrement, différent pour chaque coffre. */
  depart: string;
  contenu: string;
}

export const FORMAT = 'jeux-magiques';
/** L'autre fichier de l'application, sans mot de passe : la voix du parent. */
export const FORMAT_VOIX = 'jeux-magiques-voix';
const VERSION = 1;
/** Rend chaque essai lent pour qui voudrait deviner le mot de passe. */
const TOURS = 600_000;

export const LONGUEUR_MOT_DE_PASSE = 12;

/** Un problème à expliquer au parent, tel quel. */
export class ErreurSauvegarde extends Error {}

export const versTexte = (octets: Uint8Array): string => {
  let binaire = '';
  // Par tranches : une fonction n'accepte pas un million d'arguments
  for (let i = 0; i < octets.length; i += 32_768) {
    binaire += String.fromCharCode(...octets.subarray(i, i + 32_768));
  }
  return btoa(binaire);
};

export const versOctets = (texte: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(atob(texte), (c) => c.charCodeAt(0));

/** Transforme le mot de passe en clé de 256 bits. */
const deriverCle = async (motDePasse: string, sel: BufferSource): Promise<CryptoKey> => {
  // Le navigateur réserve le chiffrement aux adresses en https, et à localhost
  if (!crypto.subtle) {
    throw new ErreurSauvegarde(
      "Le chiffrement ne marche pas à cette adresse : ouvre l'application en https ou sur localhost.",
    );
  }
  // Un « é » peut s'écrire de deux façons selon l'appareil : on n'en garde qu'une
  const octets = new TextEncoder().encode(motDePasse.normalize('NFC'));
  const base = await crypto.subtle.importKey('raw', octets, 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: sel, iterations: TOURS },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
};

export const fermerCoffre = async (texte: string, motDePasse: string): Promise<string> => {
  const sel = crypto.getRandomValues(new Uint8Array(16));
  const depart = crypto.getRandomValues(new Uint8Array(12));
  const contenu = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: depart },
    await deriverCle(motDePasse, sel),
    new TextEncoder().encode(texte),
  );
  const coffre: Coffre = {
    format: FORMAT,
    version: VERSION,
    sel: versTexte(sel),
    depart: versTexte(depart),
    contenu: versTexte(new Uint8Array(contenu)),
  };
  return JSON.stringify(coffre);
};

const lireCoffre = (fichier: string): Coffre => {
  let lu: Partial<Record<keyof Coffre, unknown>> | null = null;
  try {
    lu = JSON.parse(fichier);
  } catch {
    // Pas du JSON : traité comme n'importe quel autre fichier étranger
  }
  if ((lu?.format as string) === FORMAT_VOIX) {
    throw new ErreurSauvegarde(
      "C'est le fichier de ta voix, sans les enfants : il se remet dans « Ta voix ».",
    );
  }
  if (lu?.format !== FORMAT) {
    throw new ErreurSauvegarde("Ce fichier n'est pas une sauvegarde des Jeux Magiques.");
  }
  if (lu.version !== VERSION) {
    throw new ErreurSauvegarde(
      "Ce fichier vient d'une version plus récente de l'application. Mets d'abord celle-ci à jour.",
    );
  }
  return lu as Coffre;
};

export const ouvrirCoffre = async (fichier: string, motDePasse: string): Promise<string> => {
  const coffre = lireCoffre(fichier);
  try {
    const cle = await deriverCle(motDePasse, versOctets(coffre.sel));
    const texte = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: versOctets(coffre.depart) },
      cle,
      versOctets(coffre.contenu),
    );
    return new TextDecoder().decode(texte);
  } catch (erreur) {
    if (erreur instanceof ErreurSauvegarde) throw erreur;
    // Le chiffrement vérifie aussi que rien n'a été modifié : les deux cas se ressemblent
    throw new ErreurSauvegarde(
      'Le mot de passe ne correspond pas, ou le fichier est abîmé. Essaie encore.',
    );
  }
};
