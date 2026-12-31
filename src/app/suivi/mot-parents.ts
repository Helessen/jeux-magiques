import type { jsPDF } from 'jspdf';
import { depuisJour, ecrireDate } from './dates';
import { nettoyer } from './pdf';

/** Ce que l'enseignant complète. Une case vide devient une ligne à remplir à la main. */
export interface ChampsMot {
  ecole: string;
  enseignant: string;
  /** Qui décide de l'usage des données : le DASEN dans une école publique. */
  responsable: string;
  baseLegale: string;
  /** À qui demander à voir, corriger ou effacer les données. */
  contact: string;
  /** Le délégué à la protection des données. */
  delegue: string;
  /** « 2027-08-31 », ou vide. */
  effacement: string;
}

export interface Mot {
  titre: string;
  ecole: string;
  introduction: string[];
  parties: { titre: string; texte: string }[];
  signature: string;
}

const A_REMPLIR = '.'.repeat(45);
const remplir = (champ: string): string => champ.replace(/\s+/g, ' ').trim() || A_REMPLIR;

/**
 * Le mot aux parents, avec les informations demandées par l'article 13 du RGPD. Il doit dire
 * exactement ce que fait l'application : à relire dès qu'elle enregistre ou envoie autre chose.
 */
export const redigerMot = (champs: ChampsMot, voixEnLigne: boolean): Mot => ({
  titre: 'Les Jeux Magiques : information aux parents',
  ecole: remplir(champs.ecole),
  introduction: [
    'Madame, Monsieur,',
    'La classe va utiliser « Les Jeux Magiques », une application de petits jeux de lecture et de mathématiques. Elle complète les activités avec de vrais objets. Voici comment sont utilisées les informations qui concernent votre enfant.',
  ],
  parties: [
    {
      titre: 'Pourquoi',
      texte:
        "Pour entraîner l'enfant, et pour aider l'enseignant à voir ce qu'il reste à travailler. La difficulté des jeux peut s'adapter aux réponses, mais aucune décision sur la scolarité n'est prise automatiquement.",
    },
    {
      titre: 'Quelles informations',
      texte:
        "Le prénom, le nom si l'enseignant le note, la classe, le groupe et une petite image. Pour chaque partie : la date, le jeu, le niveau, les questions posées, le nombre d'erreurs et le temps passé. S'y ajoutent les jeux prévus ou autorisés et les observations que l'enseignant peut écrire. Dans le jeu du château, l'enfant crée un personnage (couleur de peau, cheveux, yeux, lunettes, tenue) qui peut lui ressembler ; il est gardé avec l'étape atteinte et les réussites. Aucune photo n'est prise.",
    },
    {
      titre: 'Où elles sont gardées',
      texte:
        "Sur l'appareil utilisé en classe. L'application n'a ni compte, ni publicité, ni mesure d'audience, et elle n'envoie pas les résultats sur Internet." +
        (voixEnLigne
          ? " La voix qui lit les consignes vient d'un service en ligne du navigateur : les phrases lues, dont le prénom de l'enfant, peuvent être transmises à ce service."
          : ''),
    },
    {
      titre: 'Qui les voit',
      texte:
        "L'enseignant et les personnes de l'école qui utilisent cet appareil avec lui. Il peut en tirer un document de suivi.",
    },
    {
      titre: 'Combien de temps',
      texte: `Jusqu'au ${
        champs.effacement ? ecrireDate(depuisJour(champs.effacement)) : A_REMPLIR
      }. Elles sont ensuite effacées.`,
    },
    {
      titre: 'Le cadre',
      texte: `Responsable des données : ${remplir(champs.responsable)}. Base légale : ${remplir(champs.baseLegale)}.`,
    },
    {
      titre: 'Si vous ne le souhaitez pas',
      texte:
        "Dites-le à l'enseignant : votre enfant travaillera les mêmes notions sans l'application.",
    },
    {
      titre: 'Vos droits',
      texte: `Vous pouvez demander à voir ces informations, à les faire corriger ou à en limiter l'usage, vous y opposer et, selon les cas, les faire effacer. Contact : ${remplir(champs.contact)}. Délégué à la protection des données : ${remplir(champs.delegue)}. En cas de désaccord, vous pouvez adresser une réclamation à la CNIL (www.cnil.fr).`,
    },
  ],
  signature: remplir(champs.enseignant),
});

const MARGE = 20;
const LARGEUR = 210 - 2 * MARGE;
const BAS_DE_PAGE = 282;
const ENCRE = '#222233';

/** Écrit le mot sur une page A4, en noir pour la photocopie. */
export const ecrireMot = (pdf: jsPDF, mot: Mot): void => {
  let y = 22;
  const ecrire = (texte: string, taille: number, gras = false) => {
    pdf
      .setFont('helvetica', gras ? 'bold' : 'normal')
      .setFontSize(taille)
      .setTextColor(ENCRE);
    for (const ligne of pdf.splitTextToSize(nettoyer(texte), LARGEUR) as string[]) {
      if (y > BAS_DE_PAGE) {
        pdf.addPage();
        y = 22;
      }
      pdf.text(ligne, MARGE, y);
      y += taille * 0.47;
    }
  };
  ecrire(`École : ${mot.ecole}`, 11);
  y += 5;
  ecrire(mot.titre, 16, true);
  y += 3;
  for (const texte of mot.introduction) {
    ecrire(texte, 11);
    y += 2;
  }
  for (const { titre, texte } of mot.parties) {
    y += 1.5;
    ecrire(titre, 11, true);
    ecrire(texte, 11);
    y += 1;
  }
  y += 6;
  ecrire(`L'enseignant : ${mot.signature}`, 11);
  y += 2;
  ecrire('Date et signature :', 11);
};
