import type { jsPDF } from 'jspdf';
import { BilanChateau } from '../chateau/bilan';
import { sansEmoji } from '../moteur/texte';
import { Aide, AIDES_AFFICHEES, expliquerAide } from './aides';
import { ecrireDuree, depuisJour, ecrireHeure, ecrireJour, ecrireJourCourt } from './dates';
import { Evolution, Semaine, Tendance } from './evolution';
import {
  BilanDomaine,
  Etat,
  jeuxATravailler,
  JOURS_OBSERVES,
  NOMS_DOMAINES,
  NOMS_ETATS,
} from './points';
import { Note } from './note';
import { nettoyer } from './pdf';
import { Seance } from './seance';
import { expliquerSeuils, Reperes, seuilsDe } from './seuils';
import {
  compter,
  compterParJeu,
  Difficulte,
  pourcentage,
  StatJeu,
  taux,
  trouverDifficultes,
} from './statistiques';
import {
  compterTemps,
  estEtiquetee,
  etiqueter,
  legendeMoyenne,
  Periode,
  resumerRegularite,
  TempsDeJeu,
  TITRES,
} from './temps';

const MARGE = 18;
const BAS_DE_PAGE = 280;
const LARGEUR = 210 - 2 * MARGE;
const DROITE = MARGE + LARGEUR;
const DIFFICULTES_MAX = 10;
const HAUTEUR_GRAPHIQUE = 38;
/** La date est écrite à droite du titre. */
const LARGEUR_TITRE = 110;

const ENCRE = '#3a3a5a';
const ENCRE_PALE = '#5a5a7a';
const BLEU = '#1c7ed6';
const BLEU_PALE = '#d0ebff';
const TRAIT = '#e7eaf3';

export interface DonneesRapport {
  enfant: string;
  periode: Periode;
  /** Les parties de la période. */
  seances: readonly Seance[];
  bilans: readonly BilanDomaine[];
  aides: readonly Aide[];
  /** Les pourcentages choisis par l'adulte, ou ceux de base. */
  reperes: Reperes;
  evolution: Evolution;
  /** De la plus ancienne à la plus récente. Vide si l'adulte n'a pas voulu les inclure. */
  notes: readonly Note[];
  /** L'histoire du château, si l'enfant l'a commencée. */
  chateau?: BilanChateau | null;
}

type NommerJeu = (exercice: string, mode: string | null) => string;

/** « ⭐ Facile (de 1 à 5) » devient « Facile », pour tenir dans une colonne. */
const niveauCourt = (niveau: string): string => sansEmoji(niveau).replace(/\s*\(.*/, '');

interface StyleTexte {
  taille?: number;
  gras?: boolean;
  couleur?: string;
  align?: 'left' | 'center' | 'right';
}

/** Écrit de haut en bas, et change de page quand il n'y a plus de place. */
class Redacteur {
  y = MARGE;

  constructor(readonly pdf: jsPDF) {}

  /** Passe à la page suivante s'il reste moins que cette hauteur. Renvoie vrai dans ce cas. */
  reserver(hauteur: number): boolean {
    if (this.y + hauteur <= BAS_DE_PAGE) return false;
    this.pdf.addPage();
    this.y = MARGE;
    return true;
  }

  texte(
    texte: string,
    x: number,
    y: number,
    { taille = 10, gras = false, couleur = ENCRE, align = 'left' }: StyleTexte = {},
  ): void {
    this.pdf
      .setFont('helvetica', gras ? 'bold' : 'normal')
      .setFontSize(taille)
      .setTextColor(couleur);
    this.pdf.text(nettoyer(texte), x, y, { align });
  }

  /** Raccourcit un texte trop long pour sa colonne. */
  tronquer(texte: string, largeur: number, taille: number): string {
    this.pdf.setFont('helvetica', 'normal').setFontSize(taille);
    const propre = nettoyer(texte);
    if (this.pdf.getTextWidth(propre) <= largeur) return propre;
    let fin = propre.length;
    while (fin > 0 && this.pdf.getTextWidth(`${propre.slice(0, fin)}...`) > largeur) fin--;
    return `${propre.slice(0, fin).trimEnd()}...`;
  }

  /** Répartit un texte sur plusieurs lignes, en gardant ses retours à la ligne. */
  couper(texte: string, largeur: number, taille: number): string[] {
    this.pdf.setFont('helvetica', 'normal').setFontSize(taille);
    return this.pdf.splitTextToSize(nettoyer(texte), largeur);
  }

  /** La taille demandée, ou la plus grande qui fait tenir ce texte en gras dans la largeur. */
  tailleAjustee(texte: string, largeur: number, taille: number): number {
    this.pdf.setFont('helvetica', 'bold').setFontSize(taille);
    return Math.min(taille, (taille * largeur) / this.pdf.getTextWidth(nettoyer(texte)));
  }

  rectangle(x: number, y: number, l: number, h: number, couleur: string, rayon = 0): void {
    this.pdf.setFillColor(couleur).roundedRect(x, y, l, h, rayon, rayon, 'F');
  }

  /** Un titre de partie, qui ne reste jamais seul en bas de page. */
  titre(texte: string, suite = 20): void {
    this.y += 6;
    this.reserver(suite + 8);
    this.y += 4;
    this.texte(texte, MARGE, this.y, { taille: 13, gras: true });
    this.y += 7;
  }
}

const ecrireEntete = (page: Redacteur, enfant: string, periode: string) => {
  page.rectangle(0, 0, 210, 34, BLEU);
  page.texte('LES JEUX MAGIQUES', MARGE, 13, { taille: 9, gras: true, couleur: '#ffffff' });
  const titre = `Suivi de ${enfant}`;
  const taille = page.tailleAjustee(titre, LARGEUR_TITRE, 20);
  page.texte(titre, MARGE, 23, { taille, gras: true, couleur: '#ffffff' });
  page.texte(periode, DROITE, 18, {
    taille: 11,
    gras: true,
    couleur: '#ffffff',
    align: 'right',
  });
  page.texte(`Document créé le ${ecrireJour(new Date())}`, DROITE, 24, {
    taille: 9,
    couleur: '#ffffff',
    align: 'right',
  });
  page.y = 42;
};

const ecrireChiffres = (page: Redacteur, seances: readonly Seance[]) => {
  const total = compter(seances);
  const chiffres = [
    { nom: 'Parties jouées', valeur: String(seances.length), fond: '#e7f5ff', bord: BLEU },
    { nom: 'Temps passé', valeur: ecrireDuree(total.duree), fond: '#fff9db', bord: '#fcc419' },
    {
      nom: 'Réussite du premier coup',
      valeur: pourcentage(total),
      fond: '#ebfbee',
      bord: '#40c057',
    },
  ];
  const espace = 5;
  const largeur = (LARGEUR - 2 * espace) / 3;
  chiffres.forEach(({ nom, valeur, fond, bord }, i) => {
    const x = MARGE + i * (largeur + espace);
    page.rectangle(x, page.y, largeur, 24, fond, 2);
    page.rectangle(x, page.y, 1.6, 24, bord);
    page.texte(nom, x + 6, page.y + 8, { taille: 9.5, couleur: ENCRE_PALE });
    page.texte(valeur, x + 6, page.y + 18, { taille: 19, gras: true });
  });
  page.y += 24;
};

/** Le même graphique que dans l'onglet « Résultats ». */
const ecrireTemps = (page: Redacteur, temps: TempsDeJeu) => {
  const { pdf } = page;
  page.titre(TITRES[temps.pas], HAUTEUR_GRAPHIQUE + 20);
  page.texte(resumerRegularite(temps), MARGE, page.y - 1, { taille: 9.5, couleur: ENCRE_PALE });

  const haut = page.y + 6;
  const bas = haut + HAUTEUR_GRAPHIQUE;
  const gauche = MARGE + 15;
  const place = (DROITE - gauche) / temps.colonnes.length;
  const maximum = temps.graduations.at(-1)!;
  const hauteur = (duree: number) => (duree / maximum) * HAUTEUR_GRAPHIQUE;

  pdf.setLineWidth(0.2).setDrawColor(TRAIT);
  for (const graduation of temps.graduations) {
    const y = bas - hauteur(graduation);
    pdf.line(gauche, y, DROITE, y);
    page.texte(graduation === 0 ? '0' : ecrireDuree(graduation), gauche - 2, y + 1, {
      taille: 8,
      couleur: ENCRE_PALE,
      align: 'right',
    });
  }

  const largeur = Math.min(8, place * 0.65);
  temps.colonnes.forEach((colonne, i) => {
    const centre = gauche + place * (i + 0.5);
    const h = hauteur(colonne.duree);
    if (h > 0) {
      const rayon = Math.min(1, h / 2, largeur / 2);
      page.rectangle(centre - largeur / 2, bas - h, largeur, h, BLEU, rayon);
      // Seul le haut est arrondi : la colonne est posée sur l'axe
      page.rectangle(centre - largeur / 2, bas - h + rayon, largeur, h - rayon, BLEU);
    }
    if (temps.colonnes.length <= 10 && colonne.parties > 0) {
      page.texte(ecrireDuree(colonne.duree), centre, bas - h - 1.5, {
        taille: 8,
        gras: true,
        align: 'center',
      });
    }
    if (estEtiquetee(temps, i)) {
      page.texte(etiqueter(temps, colonne), centre, bas + 4.5, {
        taille: 8,
        couleur: ENCRE_PALE,
        align: 'center',
      });
    }
  });

  const yMoyenne = bas - hauteur(temps.moyenne);
  pdf.setLineWidth(0.4).setDrawColor(ENCRE_PALE).setLineDashPattern([1.8, 1.2], 0);
  pdf.line(gauche, yMoyenne, DROITE, yMoyenne);
  pdf.setLineDashPattern([], 0);
  page.texte(legendeMoyenne(temps), DROITE, page.y - 1, {
    taille: 9.5,
    couleur: ENCRE_PALE,
    align: 'right',
  });
  page.y = bas + 6;
};

/** Des couleurs douces, toujours à côté d'un mot : le document peut être imprimé en noir et blanc. */
const COULEURS_ETATS: Record<Etat, { fond: string; bord: string }> = {
  inconnu: { fond: '#f1f3f5', bord: '#adb5bd' },
  'a-travailler': { fond: '#ffe8cc', bord: '#f08c00' },
  'en-progres': { fond: '#e7f5ff', bord: BLEU },
  'a-l-aise': { fond: '#ebfbee', bord: '#2f9e44' },
};

const ecrireEtiquette = (page: Redacteur, texte: string, x: number, etat: Etat) => {
  const { fond, bord } = COULEURS_ETATS[etat];
  page.rectangle(x, page.y - 3.6, 40, 5, fond, 1);
  page.rectangle(x, page.y - 3.6, 1.2, 5, bord);
  page.texte(texte, x + 3.5, page.y, { taille: 9, gras: true });
};

/** Où en est l'enfant dans chaque domaine, les jeux à travailler et ce qui peut l'aider. */
const ecrirePoints = (
  page: Redacteur,
  { bilans, aides, reperes }: DonneesRapport,
  nommer: NommerJeu,
) => {
  page.titre(`Points à travailler (${JOURS_OBSERVES} derniers jours)`);
  for (const bilan of bilans) {
    const lignes: { texte: string; gras?: boolean }[] = [];
    const largeur = LARGEUR - 58;
    const jeux = jeuxATravailler(bilan).slice(0, 3);
    if (jeux.length > 0) {
      const noms = jeux.map((jeu) => nommer(jeu.id, null)).join(', ');
      lignes.push({ texte: page.tronquer(`Jeux à travailler : ${noms}`, largeur, 9) });
    }
    const duDomaine = aides.filter((aide) => bilan.jeux.some((jeu) => jeu.id === aide.jeu));
    for (const aide of duDomaine.slice(0, AIDES_AFFICHEES)) {
      const { titre, conseils } = expliquerAide(aide, (id) => nommer(id, null));
      lignes.push({ texte: page.tronquer(titre, largeur, 9), gras: true });
      for (const conseil of conseils) {
        lignes.push(...page.couper(conseil, largeur, 9).map((texte) => ({ texte })));
      }
    }
    page.reserver(7 + 5 * lignes.length);
    page.texte(NOMS_DOMAINES[bilan.categorie], MARGE, page.y, { gras: true });
    ecrireEtiquette(page, NOMS_ETATS[bilan.etat], MARGE + 58, bilan.etat);
    if (bilan.etat !== 'inconnu' && bilan.compte.questions > 0) {
      const { reussies, questions } = bilan.compte;
      page.texte(`${reussies} sur ${questions} du premier coup`, DROITE, page.y, {
        align: 'right',
      });
    }
    for (const { texte, gras } of lignes) {
      page.y += 5;
      page.texte(texte, MARGE + 58, page.y, { taille: 9, gras, couleur: ENCRE_PALE });
    }
    page.y += 7;
  }
  for (const ligne of page.couper(expliquerSeuils(new Date(), reperes), LARGEUR, 8.5)) {
    page.reserver(4);
    page.texte(ligne, MARGE, page.y, { taille: 8.5, couleur: ENCRE_PALE });
    page.y += 4;
  }
};

const HAUTEUR_COURBE = 24;

/** La réussite d'un domaine, semaine après semaine. */
const ecrireCourbe = (page: Redacteur, titre: string, semaines: Semaine[], x: number) => {
  const { pdf } = page;
  const haut = page.y + 5;
  const bas = haut + HAUTEUR_COURBE;
  const gauche = x + 11;
  const droite = x + (LARGEUR - 8) / 2;
  const place = (droite - gauche) / semaines.length;
  const discret = { taille: 7.5, couleur: ENCRE_PALE };
  page.texte(titre, x, page.y, { taille: 10, gras: true });

  pdf.setLineWidth(0.2).setDrawColor(TRAIT);
  for (const graduation of [0, 0.5, 1]) {
    const y = bas - graduation * HAUTEUR_COURBE;
    pdf.line(gauche, y, droite, y);
    page.texte(`${graduation * 100} %`, gauche - 1.5, y + 1, { ...discret, align: 'right' });
  }
  const points = semaines.flatMap(({ lundi, reussite }, i) => {
    const px = gauche + place * (i + 0.5);
    if ((semaines.length - 1 - i) % (semaines.length > 6 ? 3 : 1) === 0) {
      page.texte(ecrireJourCourt(lundi), px, bas + 4, { ...discret, align: 'center' });
    }
    return reussite === null ? [] : [{ x: px, y: bas - reussite * HAUTEUR_COURBE, reussite }];
  });
  pdf.setLineWidth(0.6).setDrawColor(BLEU);
  points.slice(1).forEach((p, i) => pdf.line(points[i].x, points[i].y, p.x, p.y));
  pdf.setFillColor(BLEU);
  for (const point of points) pdf.circle(point.x, point.y, 0.9, 'F');
  // Seules la première et la dernière valeur sont écrites, pour rester lisible
  points.forEach(({ x: px, y, reussite }, i) => {
    if (i > 0 && i < points.length - 1) return;
    // Sous le point si la courbe passe au-dessus, sauf tout en bas où sont écrites les dates
    const voisin = points[i === 0 ? 1 : i - 1];
    const dessous = y < haut + 5 || (!!voisin && voisin.y < y && bas - y > 6);
    page.texte(`${Math.round(reussite * 100)} %`, px, dessous ? y + 4.5 : y - 2, {
      taille: 8,
      gras: true,
      align: 'center',
    });
  });
  if (points.length === 0) {
    page.texte('Pas assez de parties', (gauche + droite) / 2, haut + 10, {
      ...discret,
      align: 'center',
    });
  }
};

const TENDANCES: Record<Tendance, { nom: string; etat: Etat }> = {
  progresse: { nom: 'En progrès', etat: 'a-l-aise' },
  stable: { nom: 'Stable', etat: 'inconnu' },
  difficile: { nom: 'Plus difficile', etat: 'a-travailler' },
};

/** Les progrès depuis les premières parties, quelle que soit la période du rapport. */
const ecrireEvolution = (page: Redacteur, { domaines, jeux }: Evolution, nommer: NommerJeu) => {
  page.titre('Évolution', HAUTEUR_COURBE + 20);
  page.texte('Réussite du premier coup, semaine après semaine.', MARGE, page.y - 1, {
    taille: 9.5,
    couleur: ENCRE_PALE,
  });
  page.y += 6;
  ecrireCourbe(page, NOMS_DOMAINES.lecture, domaines.lecture, MARGE);
  ecrireCourbe(page, NOMS_DOMAINES.maths, domaines.maths, MARGE + (LARGEUR + 8) / 2);
  page.y += HAUTEUR_COURBE + 17;
  if (jeux.length === 0) return;

  page.reserver(18);
  page.texte('Des premières parties aux dernières, jeu par jeu', MARGE, page.y, { gras: true });
  page.y += 6;
  const petit = { taille: 9 };
  for (const jeu of jeux) {
    page.reserver(6);
    const niveaux = [jeu.niveaux.avant, jeu.niveaux.maintenant].map(niveauCourt);
    const niveau = niveaux[0] === niveaux[1] ? niveaux[0] : `${niveaux[0]} puis ${niveaux[1]}`;
    const [avant, maintenant] = [jeu.avant, jeu.maintenant].map((t) => Math.round(t * 100));
    page.texte(page.tronquer(nommer(jeu.exercice, jeu.mode), 66, 9), MARGE, page.y, petit);
    page.texte(niveau, MARGE + 69, page.y, { ...petit, couleur: ENCRE_PALE });
    page.texte(`${avant} % puis ${maintenant} %`, MARGE + 130, page.y, {
      ...petit,
      align: 'right',
    });
    const { nom, etat } = TENDANCES[jeu.tendance];
    ecrireEtiquette(page, nom, DROITE - 40, etat);
    page.y += 6;
  }
  page.y += 1;
  page.texte(
    'Un niveau plus difficile fait souvent baisser la réussite pour un temps : monter de niveau est un progrès.',
    MARGE,
    page.y,
    { taille: 8.5, couleur: ENCRE_PALE },
  );
  page.y += 3;
};

const ecrireDifficultes = (page: Redacteur, difficultes: Difficulte[], nommer: NommerJeu) => {
  page.titre('Ce qui reste difficile');
  if (difficultes.length === 0) {
    page.texte('Rien à signaler sur cette période.', MARGE, page.y);
    page.y += 4;
    return;
  }
  for (const d of difficultes.slice(0, DIFFICULTES_MAX)) {
    page.reserver(7);
    page.texte(page.tronquer(d.notion, 52, 10), MARGE, page.y, { gras: true });
    page.texte(page.tronquer(nommer(d.exercice, d.mode), 70, 10), MARGE + 58, page.y, {
      couleur: ENCRE_PALE,
    });
    page.texte(`${d.reussies} sur ${d.questions} du premier coup`, DROITE, page.y, {
      align: 'right',
    });
    page.pdf.setLineWidth(0.2).setDrawColor(TRAIT);
    page.pdf.line(MARGE, page.y + 2, DROITE, page.y + 2);
    page.y += 6.5;
  }
};

const ecrireJeux = (page: Redacteur, jeux: StatJeu[], nommer: NommerJeu) => {
  page.titre('Réussite du premier coup, par jeu');
  const debut = MARGE + 82;
  const longueur = 42;
  for (const jeu of jeux) {
    page.reserver(6.5);
    page.texte(page.tronquer(nommer(jeu.exercice, jeu.mode), 78, 9.5), MARGE, page.y, {
      taille: 9.5,
    });
    page.rectangle(debut, page.y - 2.8, longueur, 3, BLEU_PALE);
    if (jeu.reussies > 0) {
      page.rectangle(debut, page.y - 2.8, longueur * taux(jeu), 3, BLEU);
    }
    page.texte(pourcentage(jeu), debut + longueur + 13, page.y, {
      taille: 9.5,
      gras: true,
      align: 'right',
    });
    page.texte(`${jeu.reussies} sur ${jeu.questions}, ${ecrireDuree(jeu.duree)}`, DROITE, page.y, {
      taille: 8.5,
      couleur: ENCRE_PALE,
      align: 'right',
    });
    page.y += 6.5;
  }
};

const ecrireChateau = (page: Redacteur, { resume, lignes }: BilanChateau) => {
  page.titre('Le jeu du château');
  page.texte(resume, MARGE, page.y - 1, { taille: 9.5, couleur: ENCRE_PALE });
  page.y += 5;
  for (const { titre, reussies, questions, aRevoir } of lignes) {
    const suite = page.couper(aRevoir.join(', '), 76, 9.5);
    page.reserver(6 + 4.5 * suite.length);
    page.texte(titre, MARGE, page.y, { taille: 9.5, gras: true });
    page.texte(`${reussies} sur ${questions} du premier coup`, DROITE, page.y, {
      taille: 9.5,
      align: 'right',
    });
    suite.forEach((ligne, i) => {
      if (i > 0) page.y += 4.5;
      page.texte(ligne, MARGE + 50, page.y, { taille: 9.5, couleur: ENCRE_PALE });
    });
    page.y += 6;
  }
};

/** Les notes de l'adulte, dans l'ordre chronologique. Une longue note continue sur la page suivante. */
const ecrireNotes = (page: Redacteur, notes: readonly Note[]) => {
  if (notes.length === 0) return;
  page.titre('Notes', 18);
  for (const { date, texte } of notes) {
    page.reserver(12);
    page.texte(ecrireJour(depuisJour(date)), MARGE, page.y, { taille: 9.5, gras: true });
    page.y += 5;
    for (const ligne of page.couper(texte, LARGEUR, 10)) {
      page.reserver(5);
      page.texte(ligne, MARGE, page.y);
      page.y += 5;
    }
    page.y += 3;
  }
};

const HAUTEUR_LIGNE = 5.6;
const COLONNES = { heure: MARGE + 3, jeu: MARGE + 18, niveau: MARGE + 100, score: DROITE - 3 };

const ecrireTitresJournal = (page: Redacteur) => {
  const style = { taille: 9, gras: true, couleur: '#ffffff' };
  page.rectangle(MARGE, page.y - 4, LARGEUR, 6, BLEU);
  page.texte('Heure', COLONNES.heure, page.y, style);
  page.texte('Jeu', COLONNES.jeu, page.y, style);
  page.texte('Niveau', COLONNES.niveau, page.y, style);
  page.texte('Du premier coup', COLONNES.score, page.y, { ...style, align: 'right' });
  page.y += 6;
};

/** Un tableau, du jour le plus récent au plus ancien. Ses titres reviennent à chaque page. */
const ecrireJournal = (page: Redacteur, seances: readonly Seance[], nommer: NommerJeu) => {
  page.titre('Journal des activités', 24);
  ecrireTitresJournal(page);
  const jours = new Map<string, Seance[]>();
  for (const seance of [...seances].reverse()) {
    const jour = ecrireJour(new Date(seance.debut));
    jours.set(jour, [...(jours.get(jour) ?? []), seance]);
  }
  for (const [jour, parties] of jours) {
    const ecrireTitreJour = (suite: string) => {
      page.rectangle(MARGE, page.y - 4, LARGEUR, HAUTEUR_LIGNE, '#f1f3f9');
      page.texte(`${jour}${suite}`, COLONNES.heure, page.y, { taille: 9, gras: true });
      page.texte(
        `${parties.length} ${parties.length > 1 ? 'parties' : 'partie'}, ${ecrireDuree(compter(parties).duree)}`,
        COLONNES.score,
        page.y,
        { taille: 9, align: 'right' },
      );
      page.y += HAUTEUR_LIGNE;
    };
    if (page.reserver(2 * HAUTEUR_LIGNE)) ecrireTitresJournal(page);
    ecrireTitreJour('');
    for (const seance of parties) {
      if (page.reserver(HAUTEUR_LIGNE)) {
        ecrireTitresJournal(page);
        ecrireTitreJour(' (suite)');
      }
      const { questions, reussies } = compter([seance]);
      const arret = questions < seance.nbQuestions ? ' (arrêtée)' : '';
      const style = { taille: 9 };
      page.texte(ecrireHeure(new Date(seance.debut)), COLONNES.heure, page.y, {
        ...style,
        couleur: ENCRE_PALE,
      });
      page.texte(
        page.tronquer(nommer(seance.exercice, seance.mode), 79, 9),
        COLONNES.jeu,
        page.y,
        style,
      );
      page.texte(niveauCourt(seance.niveau), COLONNES.niveau, page.y, style);
      page.texte(`${reussies} sur ${questions}${arret}`, COLONNES.score, page.y, {
        ...style,
        align: 'right',
      });
      page.y += HAUTEUR_LIGNE;
    }
  }
};

const ecrireParties = (
  page: Redacteur,
  { seances, periode, reperes }: DonneesRapport,
  nommer: NommerJeu,
) => {
  ecrireTemps(page, compterTemps(seances, periode));
  ecrireDifficultes(page, trouverDifficultes(seances, seuilsDe(new Date(), reperes)), nommer);
  ecrireJeux(page, compterParJeu(seances), nommer);
  ecrireJournal(page, seances, nommer);
};

/** Remplit un PDF vide avec le suivi d'un enfant. */
export const ecrireRapport = (pdf: jsPDF, donnees: DonneesRapport, nommer: NommerJeu): void => {
  const { enfant, periode, seances } = donnees;
  const page = new Redacteur(pdf);
  ecrireEntete(page, enfant, periode.nom);
  ecrireChiffres(page, seances);
  ecrirePoints(page, donnees, nommer);
  ecrireEvolution(page, donnees.evolution, nommer);
  if (donnees.chateau) ecrireChateau(page, donnees.chateau);
  ecrireNotes(page, donnees.notes);
  if (seances.length > 0) ecrireParties(page, donnees, nommer);

  const pages = pdf.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    pdf.setPage(i);
    const style = { taille: 8.5, couleur: ENCRE_PALE };
    page.texte(`Les Jeux Magiques, suivi de ${enfant}`, MARGE, 290, style);
    page.texte(`${i} / ${pages}`, DROITE, 290, { ...style, align: 'right' });
  }
};
