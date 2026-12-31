import type { jsPDF } from 'jspdf';
import { nettoyer } from '../suivi/pdf';
import { Dessin, peindre, preparer } from './pixels';

const ENCRE = '#3a3a5a';
/** Chaque pixel du dessin est agrandi : il reste net une fois imprimé. */
const ZOOM = 8;

export interface Diplome {
  prenom: string;
  date: string;
  personnage: Dessin;
  princesse: Dessin;
}

const enImage = (dessin: Dessin): string => {
  const petit = preparer(dessin.largeur, dessin.hauteur, (ctx) => peindre(ctx, dessin));
  return preparer(dessin.largeur * ZOOM, dessin.hauteur * ZOOM, (ctx) => {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(petit, 0, 0, dessin.largeur * ZOOM, dessin.hauteur * ZOOM);
  }).toDataURL('image/png');
};

/** Remplit une feuille A4 couchée : 297 mm sur 210. */
export const ecrireDiplome = (
  pdf: jsPDF,
  { prenom, date, personnage, princesse }: Diplome,
): void => {
  pdf.setFillColor('#fff8e6').rect(0, 0, 297, 210, 'F');
  pdf.setDrawColor('#a9713f').setLineWidth(2.5).roundedRect(10, 10, 277, 190, 6, 6);
  pdf.setLineWidth(0.7).roundedRect(14, 14, 269, 182, 4, 4);
  const ecrire = (texte: string, y: number, taille: number, couleur: string, gras = true) => {
    const propre = nettoyer(texte);
    pdf.setFont('helvetica', gras ? 'bold' : 'normal').setFontSize(taille);
    // Un prénom très long rapetisse pour rester dans le cadre
    const largeur = pdf.getTextWidth(propre);
    if (largeur > 240) pdf.setFontSize((taille * 240) / largeur);
    pdf.setTextColor(couleur).text(propre, 148.5, y, { align: 'center' });
  };
  ecrire('Diplôme du château', 42, 40, '#8f2a3c');
  const placer = (dessin: Dessin, centre: number, hauteur: number) => {
    const largeur = (hauteur * dessin.largeur) / dessin.hauteur;
    pdf.addImage(enImage(dessin), 'PNG', centre - largeur / 2, 126 - hauteur, largeur, hauteur);
  };
  placer(personnage, 118, 74);
  placer(princesse, 184, 68);
  ecrire(prenom, 150, 44, ENCRE);
  ecrire('a pris le château et libéré la princesse', 166, 20, ENCRE, false);
  ecrire(`le ${date}`, 182, 14, '#5a5a7a', false);
};
