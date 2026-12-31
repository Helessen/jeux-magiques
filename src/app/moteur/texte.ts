/** Transforme un mot en nom de fichier simple : « éléphant » devient « elephant ». */
export const slug = (texte: string): string =>
  texte
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Retire les emojis, pour les listes du parent et le PDF. */
export const sansEmoji = (texte: string): string =>
  texte.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').trim();

/** En français, « : », « ? » ou « » » ne doivent pas se retrouver seuls au début d'une ligne. */
export const insecables = (texte: string): string =>
  texte.replace(/ (?=[:;?!»])|(?<=«) /g, '\u00a0');
