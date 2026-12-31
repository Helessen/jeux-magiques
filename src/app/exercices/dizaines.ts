import { Exercice, Mode, Niveau, Parole } from '../moteur/exercice';
import { creerPioche, intervalle, melanger } from '../moteur/hasard';
import { compter } from '../moteur/indice';
import { CA_FAIT, CE_NEST_PAS, COMPTONS, ET, paroleNombre } from '../moteur/paroles';

const PHRASES = {
  dizainesConsigne: {
    cle: 'dizaines-consigne',
    texte: "Combien y en a-t-il ? Une barre, c'est dix.",
  },
  faisLeNombre: { cle: 'fais-le-nombre', texte: 'Fais le nombre' },
  compteLesBarres: { cle: 'compte-les-barres', texte: "Compte d'abord les barres de dix !" },
  tuAsFait: { cle: 'tu-as-fait', texte: 'Tu as fait' },
  jeVoudrais: { cle: 'je-voudrais', texte: 'Je voudrais' },
  ilFaut: { cle: 'il-faut', texte: 'Il faut' },
  uneDizaine: { cle: 'une-dizaine', texte: 'une dizaine' },
  dizaines: { cle: 'dizaines', texte: 'dizaines' },
  uneUnite: { cle: 'une-unite', texte: 'une unité' },
  unites: { cle: 'unites', texte: 'unités' },
};

interface NiveauDizaines extends Niveau {
  max: number;
}

interface ModeDizaines extends Mode {
  /** Vrai si l'enfant fabrique le nombre, faux s'il le reconnaît. */
  construire: boolean;
}

export interface QuestionDizaines {
  nombre: number;
  dizaines: number;
  unites: number;
  /** Les nombres proposés, ou null quand il faut construire. */
  choix: number[] | null;
}

/** Les erreurs courantes : chiffres inversés, une dizaine ou une unité de trop ou de moins. */
const nombresPieges = (nombre: number): number[] => {
  const inverse = (nombre % 10) * 10 + Math.floor(nombre / 10);
  const pieges = [inverse, nombre + 10, nombre - 10, nombre + 1, nombre - 1, nombre - 11];
  return [...new Set(pieges)].filter((n) => n !== nombre && n >= 1 && n <= 99);
};

/** « 3 dizaines et 4 unités », ou seulement « 3 dizaines ». */
const paroleDecomposition = ({ dizaines, unites }: QuestionDizaines): Parole[] => {
  const compter = (n: number, une: Parole, plusieurs: Parole) =>
    n === 1 ? [une] : [paroleNombre(n), plusieurs];
  return [
    ...compter(dizaines, PHRASES.uneDizaine, PHRASES.dizaines),
    ...(unites > 0 ? [ET, ...compter(unites, PHRASES.uneUnite, PHRASES.unites)] : []),
  ];
};

/** La réponse est un nombre, choisi sur une carte ou fabriqué avec des barres et des cubes. */
export const DIZAINES: Exercice<QuestionDizaines, number, NiveauDizaines, ModeDizaines> = {
  id: 'dizaines',
  titre: 'Dizaines et unités',
  emoji: '🧱',
  categorie: 'maths',
  classes: ['CP'],
  aide: 'Comprendre que dans 34, le 3 vaut trois paquets de dix et le 4 vaut quatre tout seuls. Une barre bleue réunit dix cubes.',
  nbQuestions: 10,
  // Les nombres jusqu'à vingt sont déjà dans les paroles communes
  paroles: [...Object.values(PHRASES), ...intervalle(21, 99).map(paroleNombre)],
  modes: [
    { nom: '👀 Je compte', construire: false, simple: true },
    { nom: '🧱 Je construis', construire: true },
  ],
  niveaux: [
    { nom: "⭐ Facile (jusqu'à 29)", max: 29 },
    { nom: "⭐⭐ Moyen (jusqu'à 59)", max: 59 },
    { nom: "⭐⭐⭐ Difficile (jusqu'à 99)", max: 99 },
  ],

  creerGenerateur({ niveau: { max }, mode: { construire } }, hasard) {
    const piocher = creerPioche(intervalle(11, max), hasard);
    return () => {
      const nombre = piocher();
      const [inverse, ...autres] = nombresPieges(nombre);
      return {
        nombre,
        dizaines: Math.floor(nombre / 10),
        unites: nombre % 10,
        choix: construire
          ? null
          : melanger([nombre, inverse, ...melanger(autres, hasard).slice(0, 2)], hasard),
      };
    };
  },

  consigne: ({ nombre, choix }) =>
    choix
      ? { ecrite: 'Combien y en a-t-il ?', parlee: [PHRASES.dizainesConsigne] }
      : {
          ecrite: `Fais le nombre ${nombre}`,
          parlee: [PHRASES.faisLeNombre, paroleNombre(nombre)],
        },

  notion: ({ nombre }) => `le nombre ${nombre}`,

  corriger(question, reponse) {
    const { nombre, choix } = question;
    if (reponse === nombre) {
      return {
        juste: true,
        paroles: [...paroleDecomposition(question), CA_FAIT, paroleNombre(nombre)],
      };
    }
    return {
      juste: false,
      paroles: choix
        ? [CE_NEST_PAS, paroleNombre(reponse), PHRASES.compteLesBarres]
        : [PHRASES.tuAsFait, paroleNombre(reponse), PHRASES.jeVoudrais, paroleNombre(nombre)],
    };
  },

  indice(question) {
    const { nombre, dizaines, unites, choix } = question;
    if (!choix) {
      return {
        ecrit: `${dizaines} × 10${unites > 0 ? ` et ${unites} × 1` : ''}`,
        etapes: [{ paroles: [PHRASES.ilFaut, ...paroleDecomposition(question)] }],
      };
    }
    const barres = intervalle(1, dizaines).map((n) => n * 10);
    return {
      ecrit: "Les barres d'abord, puis les cubes",
      etapes: [
        { paroles: [COMPTONS] },
        ...barres.map((n) => ({ paroles: [paroleNombre(n)], cible: n })),
        ...(unites > 0 ? compter(dizaines * 10 + 1, nombre) : []),
      ],
    };
  },
};
