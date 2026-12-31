import { sansEmoji } from '../moteur/texte';

/** Les polices intégrées au format PDF ne connaissent que les caractères courants. */
export const nettoyer = (texte: string): string =>
  sansEmoji(texte)
    .replace(/[\u00A0\u202F]/g, ' ')
    .replace(/\u2212/g, '-')
    .replace(/×/g, 'x');
