/** Un son sans relief plus faible que cela est du silence, ou un micro coupé. */
const VOLUME_MINIMAL = 0.01;
/** Part du volume le plus fort à partir de laquelle on considère que la personne parle. */
const PART_DE_VOIX = 0.08;
/** Durée d'une tranche analysée, en secondes. */
const TRANCHE = 0.01;
/** Une voix dure au moins 3 tranches : le clic de la souris, plus court, est ignoré. */
const TRANCHES_DE_VOIX = 3;
/** Ce que l'on garde autour de la voix, en secondes, pour ne pas couper une consonne douce. */
const MARGE_AVANT = 0.08;
const MARGE_APRES = 0.15;

const volume = (son: Float32Array): number =>
  Math.sqrt(son.reduce((somme, x) => somme + x * x, 0) / son.length);

/** Retire le silence du début et de la fin. Renvoie null si l'on n'entend personne. */
export const rogner = (son: Float32Array, frequence: number): Float32Array | null => {
  const taille = Math.round(TRANCHE * frequence);
  const volumes: number[] = [];
  for (let i = 0; i + taille <= son.length; i += taille) {
    volumes.push(volume(son.subarray(i, i + taille)));
  }
  const seuil = Math.max(
    VOLUME_MINIMAL,
    PART_DE_VOIX * volumes.reduce((a, b) => Math.max(a, b), 0),
  );
  // Les tranches où une voix commence, ou continue assez longtemps
  const parlees = volumes.flatMap((_, i) => {
    const suite = volumes.slice(i, i + TRANCHES_DE_VOIX);
    return suite.length === TRANCHES_DE_VOIX && suite.every((v) => v >= seuil) ? [i] : [];
  });
  if (parlees.length === 0) return null;
  const premiere = parlees[0];
  const derniere = parlees[parlees.length - 1] + TRANCHES_DE_VOIX;
  return son.slice(
    Math.max(0, premiere * taille - Math.round(MARGE_AVANT * frequence)),
    derniere * taille + Math.round(MARGE_APRES * frequence),
  );
};

/** Fabrique un fichier WAV, lu par tous les navigateurs : un en-tête, puis les sons bruts. */
export const encoderWav = (son: Float32Array, frequence: number): ArrayBuffer => {
  const EN_TETE = 44;
  const octets = son.length * 2;
  const vue = new DataView(new ArrayBuffer(EN_TETE + octets));
  const ecrireTexte = (position: number, texte: string) =>
    [...texte].forEach((c, i) => vue.setUint8(position + i, c.charCodeAt(0)));
  ecrireTexte(0, 'RIFF');
  vue.setUint32(4, EN_TETE - 8 + octets, true);
  ecrireTexte(8, 'WAVEfmt ');
  vue.setUint32(16, 16, true); // taille de la description qui suit
  vue.setUint16(20, 1, true); // son non compressé
  vue.setUint16(22, 1, true); // une seule voie : mono
  vue.setUint32(24, frequence, true);
  vue.setUint32(28, frequence * 2, true); // octets par seconde
  vue.setUint16(32, 2, true); // octets par mesure
  vue.setUint16(34, 16, true); // bits par mesure
  ecrireTexte(36, 'data');
  vue.setUint32(40, octets, true);
  son.forEach((x, i) =>
    vue.setInt16(EN_TETE + i * 2, Math.round(Math.max(-1, Math.min(1, x)) * 32767), true),
  );
  return vue.buffer;
};
