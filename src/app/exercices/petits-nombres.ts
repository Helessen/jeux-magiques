import { Exercice, Mode, Niveau, Parole } from '../moteur/exercice';
import { creerPioche, elementAuHasard, intervalle, melanger } from '../moteur/hasard';
import { compter, direLesCartes, seuilSelonChoix } from '../moteur/indice';
import { COMPTONS, ESSAIE_ENCORE, NON_CA_CEST, NON_CEST_LE, paroleNombre } from '../moteur/paroles';

const PHRASES = {
  ouIlYEnA: { cle: 'ou-il-y-en-a', texte: 'Montre-moi la carte où il y en a' },
  montreChiffre: { cle: 'montre-chiffre', texte: 'Montre-moi le chiffre' },
  cestLeChiffre: { cle: 'cest-le-chiffre', texte: "C'est le chiffre" },
};

interface NiveauPetitsNombres extends Niveau {
  max: number;
  /** Les objets sont dispersés au lieu d'être rangés comme sur un dé. */
  disperses: boolean;
}

type TypeNombre = 'objets' | 'chiffre';

interface ModePetitsNombres extends Mode {
  type: TypeNombre;
}

export interface CarteNombre {
  nombre: number;
  /** Les cases occupées par les objets, dans une grille de 3 × 3. */
  cases: readonly number[];
}

export interface QuestionPetitsNombres {
  type: TypeNombre;
  objet: string;
  cartes: CarteNombre[];
  bonne: CarteNombre;
}

/** Ce que l'aide montre en comptant : une carte, et combien d'objets y sont déjà comptés. */
export interface CibleCompte {
  carte: CarteNombre;
  compte: number;
}

const OBJETS = ['🍎', '⭐', '🐟', '🚗', '🎈', '🐞', '🌸', '🍪'];

const COMME_UN_DE: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
};

const question = ({ type, bonne }: QuestionPetitsNombres): Parole[] => [
  type === 'objets' ? PHRASES.ouIlYEnA : PHRASES.montreChiffre,
  paroleNombre(bonne.nombre),
];

export const PETITS_NOMBRES: Exercice<
  QuestionPetitsNombres,
  CarteNombre,
  NiveauPetitsNombres,
  ModePetitsNombres
> = {
  id: 'petits-nombres',
  titre: 'Les nombres de 1 à 5',
  emoji: '🖐️',
  categorie: 'maths',
  classes: ['PS', 'MS'],
  aide: "Trouver la carte où il y a trois objets, puis reconnaître le chiffre 3. L'enfant peut montrer la quantité avec ses doigts avant de répondre.",
  nbQuestions: 8,
  paroles: Object.values(PHRASES),
  modes: [
    { nom: "🍎 Combien d'objets ?", type: 'objets' },
    { nom: '🔢 Montre-moi le chiffre', type: 'chiffre' },
  ],
  niveaux: [
    { nom: '⭐ Facile (1 à 3)', max: 3, disperses: false },
    { nom: '⭐⭐ Moyen (1 à 4)', max: 4, disperses: false },
    { nom: '⭐⭐⭐ Difficile (1 à 5)', max: 5, disperses: true },
  ],

  creerGenerateur({ niveau: { max, disperses }, mode: { type } }, hasard) {
    const piocher = creerPioche(intervalle(1, max), hasard);
    return () => {
      const nombre = piocher();
      const cartes = melanger(intervalle(1, max), hasard).map((n) => ({
        nombre: n,
        cases: disperses ? melanger(intervalle(0, 8), hasard).slice(0, n) : COMME_UN_DE[n],
      }));
      return {
        type,
        objet: elementAuHasard(OBJETS, hasard),
        cartes,
        bonne: cartes.find((carte) => carte.nombre === nombre)!,
      };
    };
  },

  consigne: (q) => ({
    ecrite:
      q.type === 'objets' ? 'Où y en a-t-il… (écoute bien 🔊)' : 'Montre-moi le… (écoute bien 🔊)',
    parlee: question(q),
  }),

  notion: ({ type, bonne: { nombre } }) => {
    if (type === 'chiffre') return `le chiffre ${nombre}`;
    return nombre === 1 ? '1 objet' : `${nombre} objets`;
  },

  corriger({ type, bonne }, { nombre }) {
    const dit = paroleNombre(nombre);
    if (nombre !== bonne.nombre) {
      return {
        juste: false,
        paroles: [type === 'objets' ? NON_CA_CEST : NON_CEST_LE, dit, ESSAIE_ENCORE],
      };
    }
    return {
      juste: true,
      paroles:
        type === 'objets' ? intervalle(1, nombre).map(paroleNombre) : [PHRASES.cestLeChiffre, dit],
    };
  },

  indice(q, erreurs) {
    if (q.type === 'chiffre') {
      return {
        ecrit: 'Écoute le nom de chaque chiffre',
        etapes: direLesCartes(q.cartes, erreurs, (c) => paroleNombre(c.nombre), question(q)),
      };
    }
    const restantes = q.cartes.filter((carte) => !erreurs.includes(carte));
    return {
      ecrit: 'Comptons chaque carte',
      etapes: [
        { paroles: [COMPTONS] },
        ...restantes.flatMap((carte) =>
          compter(1, carte.nombre).map(({ paroles, cible }) => ({
            paroles,
            cible: { carte, compte: cible } as CibleCompte,
          })),
        ),
        { paroles: question(q) },
      ],
    };
  },

  seuilIndice: ({ cartes }) => seuilSelonChoix(cartes.length),
};
