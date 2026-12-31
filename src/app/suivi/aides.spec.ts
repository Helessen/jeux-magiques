import { Aide, expliquerAide, trouverAides } from './aides';
import { basesARevoir } from './bases';
import { bilanParDomaine, JeuSuivi } from './points';
import { Seance } from './seance';
import {
  annoncerChangement,
  expliquerSeuils,
  lireReperes,
  Reperes,
  REPERES_DE_BASE,
  seuilsDe,
} from './seuils';

const JOUR = 86_400_000;
const niveaux = [{ nom: 'Facile' }, { nom: 'Difficile' }];
const JEUX: JeuSuivi[] = [
  {
    id: 'marchand',
    categorie: 'maths',
    niveaux,
    classes: ['GS'],
    modes: [{ nom: 'Avec modèle', simple: true }, { nom: 'Sans modèle' }],
  },
  { id: 'combien', categorie: 'maths', niveaux, classes: ['MS'] },
  {
    id: 'plus',
    categorie: 'maths',
    niveaux: [{ nom: 'Facile', deuxChoix: true }, { nom: 'Difficile' }],
  },
];

const partie = (jour: number, reussies: number, plus: Partial<Seance> = {}): Seance => ({
  debut: jour * JOUR,
  exercice: 'marchand',
  mode: 'Sans modèle',
  niveau: 'Facile',
  automatique: true,
  nbQuestions: 10,
  resultats: Array.from({ length: 10 }, (_, i) => ({
    notion: 'x',
    erreurs: i < reussies ? 0 : 1,
    duree: 0,
  })),
  ...plus,
});

const le = (mois: number) => new Date(mois >= 9 ? 2026 : 2027, mois - 1, 15);

describe("Repères de l'année scolaire", () => {
  it("montent de septembre à avril, jusqu'à 80 %", () => {
    const de = (mois: number) => Object.values(seuilsDe(le(mois)));
    for (const mois of [9, 12]) expect(de(mois)).toEqual([0.5, 0.7]);
    for (const mois of [1, 3]) expect(de(mois)).toEqual([0.6, 0.75]);
    for (const mois of [4, 6, 8]) expect(de(mois)).toEqual([0.7, 0.8]);
    expect(expliquerSeuils(le(1), REPERES_DE_BASE)).toContain('moins de 60 %');
  });

  it("sont ceux de l'adulte s'il les modifie, à condition d'être cohérents", () => {
    const saison = (travailler: string, aisance: string) => ({ travailler, aisance });
    const saisie = {
      automne: saison('40', '65'),
      hiver: saison('55', '70'),
      printemps: saison('60', '80'),
      premiersEssais: '20',
    };
    const reperes = lireReperes(saisie) as Reperes;
    expect(seuilsDe(le(10), reperes)).toEqual({ travailler: 0.4, aisance: 0.65 });
    expect(reperes.premiersEssais).toBe(0.2);
    expect(lireReperes({ ...saisie, hiver: saison('70', '70') })).toContain('plus haut');
    for (const faux of ['', '101', '-5', '7,5', 'dix']) {
      expect(lireReperes({ ...saisie, automne: saison(faux, '65') })).toContain('de 0 à 100');
      expect(lireReperes({ ...saisie, premiersEssais: faux })).toContain('de 0 à 100');
    }
  });

  it('annoncent un changement deux semaines avant, puis tant que la période dure', () => {
    const annonce = (annee: number, mois: number, jour: number, reperes = REPERES_DE_BASE) => {
      const a = annoncerChangement(new Date(annee, mois - 1, jour, 12), reperes);
      return a && [a.id, a.avenir, a.avant.aisance, a.apres.aisance];
    };
    expect(annonce(2026, 12, 17)).toEqual(['2026-automne', false, 0.8, 0.7]);
    expect(annonce(2026, 12, 18)).toEqual(['2027-hiver', true, 0.7, 0.75]);
    expect(annonce(2027, 1, 1)).toEqual(['2027-hiver', false, 0.7, 0.75]);
    expect(annonce(2027, 3, 20)).toEqual(['2027-printemps', true, 0.75, 0.8]);
    expect(annonce(2027, 8, 20)).toEqual(['2027-automne', true, 0.8, 0.7]);
    const constants = { ...REPERES_DE_BASE, hiver: REPERES_DE_BASE.automne };
    expect(annonce(2027, 1, 10, constants)).toBeNull();
  });

  it('jugent autrement le même résultat en octobre et en mai', () => {
    const etat = (reussies: number, mois: number, exercice = 'marchand') => {
      const seances = [0, 1, 2].map((jour) => partie(jour, reussies, { exercice }));
      return bilanParDomaine(seances, JEUX, seuilsDe(le(mois)))[1].etat;
    };
    expect([5, 7].map((n) => etat(n, 10))).toEqual(['en-progres', 'a-l-aise']);
    expect([5, 7, 8].map((n) => etat(n, 5))).toEqual(['a-travailler', 'en-progres', 'a-l-aise']);
    // Une fois sur deux par hasard : 6 sur 10 ne suffit pas avec deux réponses possibles
    expect([6, 7, 8].map((n) => etat(n, 10, 'plus'))).toEqual([
      'a-travailler',
      'en-progres',
      'a-l-aise',
    ]);
  });
});

describe('Aides proposées', () => {
  const aides = (seances: Seance[]) => {
    const bilans = bilanParDomaine(seances, JEUX, seuilsDe(le(10)));
    return trouverAides(bilans, basesARevoir(bilans, JEUX, 'GS'), seances, JEUX, 0.3);
  };

  it("propose l'activité et le jeu d'une classe précédente, puis un réglage plus simple", () => {
    expect(aides([0, 1, 2].map((jour) => partie(jour, 4)))).toEqual([
      {
        jeu: 'marchand',
        raison: 'bloque',
        activite: 'combien',
        base: 'combien',
        plusSimple: { genre: 'mode', nom: 'Avec modèle' },
      },
    ]);
  });

  it("ne propose un niveau que si l'adulte l'a imposé, ni un réglage déjà choisi", () => {
    const simple = (plus: Partial<Seance>) =>
      aides([0, 1, 2].map((jour) => partie(jour, 4, plus)))[0].plusSimple;
    expect(simple({ niveau: 'Difficile', automatique: false })).toEqual({
      genre: 'niveau',
      nom: 'Facile',
    });
    expect(simple({ mode: 'Avec modèle' })).toBeUndefined();
  });

  it('propose de revoir la pratique après un premier essai à 30 % ou moins', () => {
    expect(aides([partie(0, 3)])).toEqual([
      { jeu: 'marchand', raison: 'premiers-essais', activite: 'marchand' },
    ]);
    expect(aides([partie(0, 4)])).toEqual([]);
    // Une réussite suffit pour ne plus le signaler
    expect(aides([partie(0, 2), partie(1, 6)])).toEqual([]);
    // Une partie arrêtée tout de suite ne dit rien
    const arretee = partie(0, 0);
    expect(aides([{ ...arretee, resultats: arretee.resultats.slice(0, 2) }])).toEqual([]);
  });

  it("s'explique sans rien promettre de ce qui n'existe pas", () => {
    const aide: Aide = { jeu: 'plus', raison: 'bloque', activite: 'plus' };
    expect(expliquerAide(aide, (id) => id)).toEqual({
      titre: 'Pour aider dans « plus »',
      conseils: ["Avec de vrais objets : l'activité « plus »"],
    });
  });
});
