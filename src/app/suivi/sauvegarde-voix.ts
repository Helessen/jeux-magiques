import { ErreurSauvegarde, FORMAT, FORMAT_VOIX, versOctets, versTexte } from './coffre';

/** Un fichier WAV par clé de parole. */
export type Sons = ReadonlyMap<string, ArrayBuffer>;

/**
 * La voix du parent dans un fichier. Il n'a pas de mot de passe : c'est souvent la seule copie, et
 * un mot de passe oublié la ferait perdre.
 */
interface FichierVoix {
  format: typeof FORMAT_VOIX;
  version: typeof VERSION;
  date: number;
  /** Le JSON ne contient que du texte : chaque son y est écrit en base64. */
  sons: Record<string, string>;
}

export interface VoixSauvegardee {
  date: number;
  sons: Sons;
}

const VERSION = 1;

const ABIME = 'Ce fichier est abîmé : rien ne peut en être repris. Essaie avec une autre copie.';

/** Un fichier WAV commence par « RIFF », et contient « WAVE » un peu plus loin. */
const estUnWav = (son: ArrayBuffer): boolean => {
  const debut = String.fromCharCode(...new Uint8Array(son.slice(0, 12)));
  return debut.startsWith('RIFF') && debut.endsWith('WAVE');
};

export const ecrireVoix = ({ date, sons }: VoixSauvegardee): string => {
  const fichier: FichierVoix = {
    format: FORMAT_VOIX,
    version: VERSION,
    date,
    sons: Object.fromEntries([...sons].map(([cle, son]) => [cle, versTexte(new Uint8Array(son))])),
  };
  return JSON.stringify(fichier);
};

export const lireVoix = (texte: string): VoixSauvegardee => {
  let lu: Partial<Record<keyof FichierVoix, unknown>> | null;
  try {
    lu = JSON.parse(texte);
  } catch {
    // Pas du JSON : un autre fichier, ou une copie interrompue
    throw new ErreurSauvegarde(
      texte.startsWith(`{"format":"${FORMAT_VOIX}"`)
        ? ABIME
        : "Ce fichier n'est pas une sauvegarde de ta voix.",
    );
  }
  if (lu?.format === FORMAT) {
    throw new ErreurSauvegarde(
      "C'est le fichier des enfants, sans ta voix : il s'importe dans « Enfants ».",
    );
  }
  if (lu?.format !== FORMAT_VOIX) {
    throw new ErreurSauvegarde("Ce fichier n'est pas une sauvegarde de ta voix.");
  }
  if (lu.version !== VERSION) {
    throw new ErreurSauvegarde(
      "Ce fichier vient d'une version plus récente de l'application. Mets d'abord celle-ci à jour.",
    );
  }
  try {
    const { date, sons } = lu as FichierVoix;
    const lus = new Map(Object.entries(sons).map(([cle, son]) => [cle, versOctets(son).buffer]));
    if (!Number.isFinite(date) || lus.size === 0 || ![...lus.values()].every(estUnWav)) {
      throw new Error('Contenu inattendu');
    }
    return { date, sons: lus };
  } catch {
    throw new ErreurSauvegarde(ABIME);
  }
};

const identiques = (a: ArrayBuffer, b: ArrayBuffer): boolean => {
  const [x, y] = [new Uint8Array(a), new Uint8Array(b)];
  return x.length === y.length && x.every((octet, i) => octet === y[i]);
};

/** Trie les phrases du fichier selon ce qui est déjà enregistré ici. */
export const comparerVoix = (
  fichier: Sons,
  ici: Sons,
): { nouvelles: string[]; differentes: string[] } => {
  const cles = [...fichier.keys()];
  return {
    nouvelles: cles.filter((cle) => !ici.has(cle)),
    differentes: cles.filter(
      (cle) => ici.has(cle) && !identiques(fichier.get(cle)!, ici.get(cle)!),
    ),
  };
};
