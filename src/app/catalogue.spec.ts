import { PAROLES_CHATEAU } from './chateau/paroles-chateau';
import { JEUX } from './catalogue';
import { ACTIVITES } from './donnees/activites';
import { BASES } from './donnees/bases';
import { grouperParoles } from './ecrans/parent/enregistrements';
import { CLASSES } from './moteur/classe';
import { Exercice, Parole } from './moteur/exercice';
import { PLUS } from './exercices/plus';
import { PAROLES_COMMUNES } from './moteur/paroles';
import { Partie } from './moteur/partie';

/** Assez de tirages pour voir toutes les questions de chaque niveau. */
const TIRAGES = 400;
const PRENOM = 'Zoé-Noël';

/** Des réponses possibles, justes et fausses, selon la forme de la question. */
const reponsesPossibles = (question: any): unknown[] => {
  if (question.tuiles) return [question.syllabe.texte, ...question.tuiles];
  if (question.cartes) return question.cartes;
  if (question.sac) return Array.from({ length: question.sac.reserve }, (_, n) => n + 1);
  if (question.boites) return question.boites;
  if (question.paires) return ['fini', 'oublis'];
  if (question.animaux) return [question.attendus, ...question.animaux.map((a: unknown) => [a])];
  if (question.traits) return ['fini', 'sorti'];
  if (question.lettres) return [question.mot.texte, ...question.lettres];
  if (question.choix) return question.choix;
  return Array.from({ length: 21 }, (_, n) => n);
};

/** Le bilan d'une partie où l'enfant s'est trompé à quelques questions. */
const bilanDe = (total: number, ratees: number) => {
  const mode = { nom: '', nbQuestions: total };
  const niveau = PLUS.niveaux[0];
  const partie = new Partie(PLUS, { niveau, mode });
  for (let i = 0; i < total; i++) {
    if (i > 0) partie.questionSuivante();
    const { quantites } = partie.question;
    if (i < ratees) partie.repondre(Math.min(...quantites));
    partie.repondre(Math.max(...quantites));
  }
  return partie.bilan();
};

const erreursPossibles = (jeu: Exercice, question: unknown): unknown[] =>
  reponsesPossibles(question).filter((r) => r !== 0 && !jeu.corriger(question, r).juste);

describe('Paroles à enregistrer', () => {
  const communes = PAROLES_COMMUNES.map((p) => p.cle);

  it.each(JEUX.map(({ exercice }) => exercice))('$id : tout ce qui est dit est listé', (jeu) => {
    const dites = new Map<string, Parole>();
    for (const mode of jeu.modes) {
      for (const niveau of jeu.niveaux) {
        const tirer = jeu.creerGenerateur({ niveau, mode, prenom: PRENOM }, Math.random);
        for (let i = 0; i < TIRAGES; i++) {
          const question = tirer();
          const paroles = [
            ...(jeu.preparation?.(question)?.parlee ?? []),
            ...jeu.consigne(question).parlee,
            ...reponsesPossibles(question).flatMap((r) => jeu.corriger(question, r).paroles),
            ...erreursPossibles(jeu, question).flatMap((r) =>
              (jeu.indice?.(question, [r]).etapes ?? []).flatMap((etape) => etape.paroles),
            ),
          ];
          // Un cri d'animal est fourni avec l'application : il n'est pas à enregistrer
          for (const parole of paroles) if (!parole.fichier) dites.set(parole.cle, parole);
        }
      }
    }
    const duJeu = [...jeu.paroles, ...(jeu.parolesPour?.(PRENOM) ?? [])].map((p) => p.cle);
    const listees = new Set([...communes, ...duJeu]);
    expect([...dites.keys()].filter((cle) => !listees.has(cle))).toEqual([]);
    // Et rien d'inutile : le parent n'enregistre que ce que l'enfant peut entendre
    expect(duJeu.filter((cle) => !dites.has(cle))).toEqual([]);
  });

  it('liste aussi tout ce qui est dit pendant et à la fin de chaque partie', () => {
    for (const { exercice } of JEUX) {
      const listees = new Set([...communes, ...exercice.paroles.map((p) => p.cle)]);
      for (const mode of exercice.modes) {
        const total = mode.nbQuestions ?? exercice.nbQuestions;
        for (let ratees = 0; ratees <= total; ratees++) {
          const dites = bilanDe(total, ratees).paroles.map((p) => p.cle);
          expect(dites.filter((cle) => !listees.has(cle))).toEqual([]);
        }
      }
    }
  });

  it('donne un seul texte par nom de fichier, et un groupe à chacun', () => {
    const paroles = [
      ...PAROLES_COMMUNES,
      ...JEUX.flatMap(({ exercice }) => exercice.paroles),
      ...PAROLES_CHATEAU,
    ];
    const textes = new Map<string, Set<string>>();
    for (const { cle, texte } of paroles) {
      textes.set(cle, (textes.get(cle) ?? new Set()).add(texte));
    }
    expect([...textes].filter(([, t]) => t.size > 1)).toEqual([]);
    const groupes = grouperParoles(paroles);
    expect(groupes.flatMap((g) => g.paroles)).toHaveLength(textes.size);
    expect(groupes.every((g) => g.paroles.length > 0)).toBe(true);
  });
});

describe('Bases à revoir', () => {
  it('ne cite que des jeux qui existent, dont un vient toujours d’une classe précédente', () => {
    const rang = (id: string) => {
      const classes = JEUX.find((jeu) => jeu.exercice.id === id)!.exercice.classes!;
      return CLASSES.findIndex((c) => classes.includes(c.id));
    };
    for (const [id, bases] of Object.entries(BASES)) {
      expect(Math.min(...bases.map(rang)), id).toBeLessThan(rang(id));
    }
  });
});

describe('Activités avec de vrais objets', () => {
  it('il y en a une pour chaque jeu, et aucune en trop', () => {
    expect(Object.keys(ACTIVITES).sort()).toEqual(JEUX.map((jeu) => jeu.exercice.id).sort());
  });
});
