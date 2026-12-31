import { COMBAT } from './combat';
import { Parole } from '../moteur/exercice';

export const CHOISIS: Parole = { cle: 'chateau-personnage', texte: 'Crée ton personnage !' };
export const CONSIGNE_ARCHERS: Parole = {
  cle: 'chateau-archers',
  texte: 'Trouve la même lettre en minuscule !',
};
export const FLECHES_EN_PLUS: Parole = {
  cle: 'chateau-fleches',
  texte: "Plus de flèches ! En voilà d'autres, avec la petite lettre à côté.",
};
export const REMPARTS_LIBRES: Parole = {
  cle: 'chateau-remparts',
  texte: 'Bravo, les remparts sont libres !',
};
export const DIFFICULTES_DITES: Parole = {
  cle: 'chateau-difficulte',
  texte: 'Choisis : facile, moyen ou difficile ?',
};
export const CONSIGNE_PRENOM: Parole = {
  cle: 'chateau-prenom',
  texte: "Écris ton prénom pour déclarer l'attaque !",
};
export const JE_SUIS: Parole = { cle: 'chateau-je-suis', texte: 'Je suis' };
export const A_L_ATTAQUE: Parole = { cle: 'chateau-attaque', texte: "à l'attaque !" };
export const CONSIGNE_HERSE: Parole = {
  cle: 'chateau-herse',
  texte: 'Donne un coup de bélier pour chaque syllabe :',
};
export const HERSE_OUVERTE: Parole = {
  cle: 'chateau-herse-ouverte',
  texte: 'Bravo, la herse est ouverte !',
};
export const CONSIGNE_DALLE: Parole = {
  cle: 'chateau-dalle',
  texte: 'Quelle dalle vient après ?',
};
export const MAUVAISE_DALLE: Parole = {
  cle: 'chateau-dalle-coule',
  texte: 'Plouf ! Regarde bien les couleurs.',
};
export const COUR_TRAVERSEE: Parole = {
  cle: 'chateau-cour',
  texte: 'Bravo, la cour est traversée !',
};
export const PORTE_OUVERTE: Parole = {
  cle: 'chateau-porte',
  texte: 'Bravo, la porte est ouverte !',
};
export const QUEL_NOMBRE: Parole = {
  cle: 'chateau-marche-nombre',
  texte: "Quel nombre manque sur l'escalier ?",
};
export const QUEL_CHIFFRE: Parole = {
  cle: 'chateau-marche-chiffre',
  texte: "Quel chiffre manque sur l'escalier ?",
};
export const EN_HAUT: Parole = {
  cle: 'chateau-en-haut',
  texte: 'Bravo, te voilà en haut !',
};
export const CONSIGNE_TABLEAU: Parole = {
  cle: 'chateau-tableau',
  texte: 'Trouve le tableau qui commence comme',
};
export const PASSAGE_TROUVE: Parole = {
  cle: 'chateau-passage',
  texte: 'Bravo, les passages sont trouvés !',
};
export const CHEF_VAINCU: Parole = {
  cle: 'chateau-chef',
  texte: "Bravo, le chef s'enfuit !",
};
export const CONSIGNE_CAGE: Parole = {
  cle: 'chateau-cage',
  texte: 'Ouvre la cage !',
};
export const PRINCESSE_LIBRE: Parole = {
  cle: 'chateau-princesse',
  texte: 'Bravo, la princesse est libre !',
};
export const AU_CACHOT_EN_GLISSANT: Parole = {
  cle: 'chateau-glisse-cachot',
  texte: "Oh non, tu glisses jusqu'au cachot !",
};
export const AU_CACHOT_PAR_L_EAU: Parole = {
  cle: 'chateau-eau-cachot',
  texte: "Oh non, l'eau t'emporte au cachot !",
};
export const DES_GARDES: Parole = { cle: 'chateau-des-gardes', texte: 'Oh non, des gardes !' };
export const GARDES_NOMBRES: Parole = {
  cle: 'chateau-gardes-nombres',
  texte: 'Touche les gardes, du plus petit nombre au plus grand !',
};
export const GARDES_CHIFFRES: Parole = {
  cle: 'chateau-gardes-chiffres',
  texte: 'Touche les gardes, du plus petit chiffre au plus grand !',
};
export const GARDES_DEBOUT: Parole = {
  cle: 'chateau-gardes-debout',
  texte: "Raté, ils se relèvent ! Le plus petit, c'était",
};
export const GARDES_BATTUS: Parole = {
  cle: 'chateau-gardes-battus',
  texte: 'Bravo, les gardes sont assommés !',
};
export const CONSIGNE_CACHOT: Parole = {
  cle: 'chateau-cachot',
  texte: 'Compte les points pour trouver la clé !',
};
export const SORTI: Parole = {
  cle: 'chateau-sorti',
  texte: 'Te voilà libre !',
};
export const FETE: Parole = {
  cle: 'chateau-fete',
  texte: 'Bravo, le château est à toi !',
};
export const ET_MAINTENANT: Parole = { cle: 'chateau-et-maintenant', texte: 'Et maintenant ?' };
/** À enregistrer dans « Ta voix ». */
export const PAROLES_CHATEAU = [
  DIFFICULTES_DITES,
  CHOISIS,
  CONSIGNE_PRENOM,
  JE_SUIS,
  A_L_ATTAQUE,
  CONSIGNE_ARCHERS,
  FLECHES_EN_PLUS,
  REMPARTS_LIBRES,
  CONSIGNE_HERSE,
  HERSE_OUVERTE,
  CONSIGNE_DALLE,
  MAUVAISE_DALLE,
  COUR_TRAVERSEE,
  PORTE_OUVERTE,
  QUEL_NOMBRE,
  QUEL_CHIFFRE,
  EN_HAUT,
  CONSIGNE_TABLEAU,
  PASSAGE_TROUVE,
  CHEF_VAINCU,
  CONSIGNE_CAGE,
  PRINCESSE_LIBRE,
  AU_CACHOT_EN_GLISSANT,
  AU_CACHOT_PAR_L_EAU,
  DES_GARDES,
  GARDES_NOMBRES,
  GARDES_CHIFFRES,
  GARDES_DEBOUT,
  GARDES_BATTUS,
  CONSIGNE_CACHOT,
  SORTI,
  FETE,
  ET_MAINTENANT,
  ...COMBAT.paroles,
];
