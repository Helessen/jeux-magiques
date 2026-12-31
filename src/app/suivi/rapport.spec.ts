import { jsPDF } from 'jspdf';
import { calculerEvolution } from './evolution';
import { DonneesRapport, ecrireRapport } from './rapport';
import { Seance } from './seance';
import { REPERES_DE_BASE } from './seuils';

const SEMAINE = { nom: '7 derniers jours', jours: 7 };

const EVOLUTION = calculerEvolution([], []);
const nommer = (exercice: string) => exercice;
const donnees = (plus: Partial<DonneesRapport> = {}): DonneesRapport => ({
  enfant: 'Léo',
  periode: SEMAINE,
  seances: [],
  bilans: [],
  aides: [],
  reperes: REPERES_DE_BASE,
  evolution: EVOLUTION,
  notes: [],
  ...plus,
});

const partie = (numero: number): Seance => ({
  debut: Date.now() - numero * 60_000,
  exercice: 'calculs',
  mode: '🍎 Avec des objets',
  niveau: '⭐⭐ Moyen (+ et − jusqu’à 10)',
  nbQuestions: 2,
  resultats: [{ notion: '8 − 3', erreurs: 1, duree: 20_000 }],
});

/** Écrit le rapport, et renvoie le nombre de pages et tous les textes écrits. */
const ecrire = (nombre: number) => {
  const pdf = new jsPDF();
  const texte = vi.spyOn(pdf, 'text');
  const seances = Array.from({ length: nombre }, (_, i) => partie(nombre - i));
  ecrireRapport(pdf, donnees({ seances }), nommer);
  return { pages: pdf.getNumberOfPages(), textes: texte.mock.calls.map(([t]) => t) };
};

describe('Rapport PDF', () => {
  it('tient sur deux pages pour quelques parties', () => {
    const { pages, textes } = ecrire(4);
    expect(pages).toBeLessThanOrEqual(2);
    expect(textes).toContain('Suivi de Léo');
    expect(textes).toContain('Temps de jeu par jour');
    expect(textes).toContain('0 sur 1 (arrêtée)');
  });

  it('réduit un nom trop long pour laisser la place à la date', () => {
    const pdf = new jsPDF();
    const taille = vi.spyOn(pdf, 'setFontSize');
    const nom = 'Marie-Christine de La Rochefoucauld (2026-2027)';
    ecrireRapport(pdf, donnees({ enfant: nom }), nommer);
    const titre = Math.min(
      ...taille.mock.calls
        .slice(0, 4)
        .map(([t]) => t)
        .filter((t) => t > 9),
    );
    pdf.setFont('helvetica', 'bold').setFontSize(titre);
    expect(titre).toBeLessThan(20);
    expect(pdf.getTextWidth(`Suivi de ${nom}`)).toBeLessThanOrEqual(110.01);
  });

  it('remplace les caractères absents des polices du PDF', () => {
    const { textes } = ecrire(4);
    expect(textes).toContain('8 - 3');
    expect(textes).toContain('Moyen');
  });

  it('répète les titres du tableau sur chaque page du journal', () => {
    const { pages, textes } = ecrire(120);
    expect(pages).toBeGreaterThan(2);
    const titres = textes.filter((t) => t === 'Heure').length;
    expect(titres).toBeGreaterThanOrEqual(pages - 1);
  });

  it("résume les points à travailler, les aides et l'évolution", () => {
    const pdf = new jsPDF();
    const texte = vi.spyOn(pdf, 'text');
    const compte = { questions: 30, reussies: 15, duree: 0 };
    const etat = 'a-travailler' as const;
    const jeu = { id: 'calculs', etat, persiste: true, compte };
    const bilans = [{ categorie: 'maths' as const, etat, compte, jeux: [jeu] }];
    const aides = [
      { jeu: 'calculs', raison: 'bloque' as const, activite: 'boite10', base: 'boite10' },
    ];
    const niveaux = [{ nom: 'Facile' }, { nom: 'Moyen' }];
    const seances = [0, 1, 2, 3].map((i) => ({
      ...partie(i),
      debut: Date.now() - (3 - i) * 7 * 86_400_000,
      niveau: niveaux[Math.floor(i / 2)].nom,
      resultats: Array.from({ length: 6 }, () => ({ notion: 'x', erreurs: 3 - i, duree: 0 })),
    }));
    const evolution = calculerEvolution(seances, [{ id: 'calculs', categorie: 'maths', niveaux }]);
    ecrireRapport(pdf, donnees({ seances, bilans, aides, evolution }), nommer);
    const textes = texte.mock.calls.map(([t]) => t);
    expect(textes.join(' ')).toContain("Un jeu d'une classe précédente : « boite10 »");
    expect(textes).toEqual(
      expect.arrayContaining([
        'À travailler',
        'Jeux à travailler : calculs',
        'Pour aider dans « calculs »',
        'Évolution',
        'Facile puis Moyen',
        '0 % puis 50 %',
        'En progrès',
      ]),
    );
  });

  it("écrit les notes dans l'ordre reçu, même sans aucune partie", () => {
    const pdf = new jsPDF();
    const texte = vi.spyOn(pdf, 'text');
    const note = (date: string, contenu: string) => ({
      id: date,
      profil: 'leo',
      date,
      texte: contenu,
      creee: 0,
    });
    const notes = [
      note('2026-12-01', 'Compte jusqu’à 8.\nAvec des jetons.'),
      note('2026-12-15', 'mot '.repeat(250).trim()),
    ];
    ecrireRapport(pdf, donnees({ notes }), nommer);
    const textes = texte.mock.calls.map(([t]) => t as string);
    const debut = textes.indexOf('Notes');
    expect(textes.slice(debut + 1, debut + 5)).toEqual([
      'mardi 1 décembre 2026',
      'Compte jusqu’à 8.',
      'Avec des jetons.',
      'mardi 15 décembre 2026',
    ]);
    expect(
      textes
        .filter((t) => t.startsWith('mot mot'))
        .join(' ')
        .split(' '),
    ).toHaveLength(250);
    expect(textes).not.toContain('Journal des activités');
  });

  it("ajoute le jeu du château quand l'enfant l'a commencé", () => {
    const pdf = new jsPDF();
    const texte = vi.spyOn(pdf, 'text');
    const ligne = {
      id: 'cour',
      emoji: '🟦',
      titre: 'Les dalles piégées',
      reussies: 2,
      questions: 3,
    };
    const chateau = {
      resume: '4 épreuves gagnées sur 9, niveau facile.',
      lignes: [{ ...ligne, aRevoir: ['motif AB'] }],
    };
    ecrireRapport(pdf, donnees({ chateau }), nommer);
    const textes = texte.mock.calls.map(([t]) => t);
    expect(textes).toEqual(
      expect.arrayContaining(['Le jeu du château', '2 sur 3 du premier coup', 'motif AB']),
    );
  });
});
