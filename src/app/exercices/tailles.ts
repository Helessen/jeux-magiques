import { Exercice, Mode, Niveau, Parole } from '../moteur/exercice';
import { creerPioche, melanger } from '../moteur/hasard';
import { ESSAIE_ENCORE, NON_CA_CEST } from '../moteur/paroles';

const PHRASES = {
  rangeTailles: {
    cle: 'range-tailles',
    texte: 'Range du plus petit au plus grand. Touche le plus petit en premier.',
  },
  montreMoi: { cle: 'montre-moi', texte: 'Montre-moi' },
  cestBien: { cle: 'cest-bien', texte: "C'est bien" },
  encorePlusPetit: { cle: 'encore-plus-petit', texte: 'Non, il y en a un plus petit.' },
  duPlusPetit: { cle: 'du-petit-au-grand', texte: 'Du plus petit au plus grand !' },
  suivantPetit: {
    cle: 'suivant-petit',
    texte: "Regarde ceux qui restent. Le plus petit, c'est lui.",
  },
};

const NOMS = ['le petit', 'le moyen', 'le grand'];

const paroleTaille = (nom: string): Parole => ({
  cle: nom.replace('le ', 'taille-'),
  texte: nom,
});

interface NiveauTailles extends Niveau {
  /** De la plus petite à la plus grande. */
  tailles: readonly number[];
  /** Des animaux différents : un petit éléphant et une grande souris, c'est la taille qui compte. */
  varies: boolean;
}

interface ModeTailles extends Mode {
  type: 'ranger' | 'montrer';
}

export interface Animal {
  emoji: string;
  taille: number;
}

export interface QuestionTailles {
  type: ModeTailles['type'];
  varies: boolean;
  /** Dans le désordre, comme à l'écran. */
  animaux: Animal[];
  /** Ceux qu'il faut toucher, dans l'ordre. */
  attendus: Animal[];
  /** Quand il faut en montrer un seul : « le moyen ». */
  nom: string | null;
}

const OURS = '🐻';
const EMOJIS = ['🐘', '🐭', '🐰', '🐸', '🐼', '🦁', '🐥', '🐮'];

/** La réponse est la suite des animaux touchés : tous dans l'ordre, ou jusqu'à la première erreur. */
export const TAILLES: Exercice<QuestionTailles, readonly Animal[], NiveauTailles, ModeTailles> = {
  id: 'tailles',
  titre: 'Petit, moyen, grand',
  emoji: '🐻',
  categorie: 'maths',
  classes: ['PS', 'MS'],
  aide: "Ranger des ours du plus petit au plus grand, ou montrer « le petit », « le moyen » ou « le grand ». Au niveau difficile, les animaux changent : un éléphant peut être le plus petit de l'image.",
  nbQuestions: 6,
  paroles: [...Object.values(PHRASES), ...NOMS.map(paroleTaille)],
  modes: [
    { nom: '📏 Range du plus petit au plus grand', type: 'ranger' },
    { nom: '👉 Montre-moi le petit, le moyen…', type: 'montrer', simple: true },
  ],
  niveaux: [
    { nom: '⭐ Facile (3 ours)', tailles: [54, 92, 150], varies: false },
    { nom: '⭐⭐ Moyen (tailles proches)', tailles: [84, 114, 150], varies: false },
    { nom: '⭐⭐⭐ Difficile (animaux différents)', tailles: [62, 88, 116, 150], varies: true },
  ],

  creerGenerateur({ niveau: { tailles, varies }, mode: { type } }, hasard) {
    const piocherNom = creerPioche(NOMS, hasard);
    return () => {
      const utiles = type === 'ranger' ? tailles : tailles.slice(-NOMS.length);
      const emojis = melanger(EMOJIS, hasard);
      const ordre = utiles.map((taille, i) => ({ emoji: varies ? emojis[i] : OURS, taille }));
      const nom = type === 'montrer' ? piocherNom() : null;
      return {
        type,
        varies,
        animaux: melanger(ordre, hasard),
        attendus: nom ? [ordre[NOMS.indexOf(nom)]] : ordre,
        nom,
      };
    };
  },

  consigne: ({ nom }) =>
    nom
      ? {
          ecrite: 'Montre-moi… (écoute bien 🔊)',
          parlee: [PHRASES.montreMoi, paroleTaille(nom)],
        }
      : { ecrite: 'Range du plus petit au plus grand !', parlee: [PHRASES.rangeTailles] },

  notion: ({ nom, varies }) => {
    if (nom) return nom;
    return varies ? 'ranger des animaux différents' : 'ranger trois ours';
  },

  corriger({ nom, attendus, animaux }, touches) {
    const juste =
      touches.length === attendus.length && touches.every((animal, i) => animal === attendus[i]);
    if (nom) {
      const rangs = [...animaux].sort((a, b) => a.taille - b.taille);
      const choisi = paroleTaille(NOMS[rangs.indexOf(touches[0])]);
      return juste
        ? { juste, paroles: [PHRASES.cestBien, choisi] }
        : { juste, paroles: [NON_CA_CEST, choisi, ESSAIE_ENCORE] };
    }
    if (!juste) return { juste, paroles: [PHRASES.encorePlusPetit, ESSAIE_ENCORE] };
    return {
      juste,
      paroles:
        attendus.length === NOMS.length
          ? // La case de chaque ours s'éclaire quand la voix le nomme
            attendus.map((animal, i) => ({ ...paroleTaille(NOMS[i]), cible: animal }))
          : [PHRASES.duPlusPetit],
    };
  },

  indice({ nom, attendus, animaux }, erreurs) {
    if (nom) {
      const rangs = [...animaux].sort((a, b) => a.taille - b.taille);
      return {
        ecrit: 'Écoute bien la taille de chacun',
        etapes: [
          ...rangs.map((animal, i) => ({ paroles: [paroleTaille(NOMS[i])], cible: animal })),
          { paroles: [PHRASES.montreMoi, paroleTaille(nom)] },
        ],
      };
    }
    // Le dernier essai s'arrête à l'erreur : on montre l'animal qu'il fallait toucher
    return {
      ecrit: 'Le plus petit de ceux qui restent',
      etapes: [{ paroles: [PHRASES.suivantPetit], cible: attendus[erreurs.at(-1)!.length - 1] }],
    };
  },

  seuilIndice: ({ nom }) => (nom ? 1 : 2),
};
