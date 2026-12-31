import { Mot, MOTS, paroleNom } from '../donnees/mots';
import { QuestionCartes } from '../moteur/cartes';
import { Exercice, Mode, Niveau, Parole } from '../moteur/exercice';
import { creerPioche, elementAuHasard, Hasard, melanger } from '../moteur/hasard';
import { direLesCartes, seuilSelonChoix } from '../moteur/indice';
import { ESSAIE_ENCORE, NON, NON_CA_CEST } from '../moteur/paroles';
import { carteMot, CarteMot } from './cartes-mots';

const PHRASES = {
  montreMoi: { cle: 'montre-moi', texte: 'Montre-moi' },
  intrusConsigne: {
    cle: 'intrus-consigne',
    texte: "Trouve l'intrus : l'image qui n'est pas de la même famille.",
  },
  cestBien: { cle: 'cest-bien', texte: "C'est bien" },
  nestPasDeLaFamille: { cle: 'nest-pas-de-la-famille', texte: "n'est pas de la même famille." },
  vaAvecLesAutres: { cle: 'va-avec-les-autres', texte: 'va avec les autres.' },
};

interface NiveauImagier extends Niveau {
  nbCartes: number;
}

type TypeMode = 'montre' | 'intrus';

interface ModeImagier extends Mode {
  type: TypeMode;
}

export interface QuestionImagier extends QuestionCartes<CarteMot> {
  type: TypeMode;
  /** En mode intrus, la famille des autres images. */
  famille: string | null;
}

/** Familles utilisées pour l'intrus : assez de mots, et pas d'ambiguïté. */
const FAMILLES: Record<string, string> = {
  animaux: 'Les autres sont des animaux.',
  nourriture: 'Les autres, ça se mange.',
  transports: 'Les autres sont des véhicules.',
  vetements: 'Les autres sont des vêtements.',
  corps: 'Les autres sont des parties du corps.',
};

const paroleFamille = (famille: string): Parole => ({
  cle: `famille-${famille}`,
  texte: FAMILLES[famille],
});

const NOMS_FAMILLES: Record<string, string> = {
  animaux: 'animaux',
  nourriture: 'nourriture',
  transports: 'véhicules',
  vetements: 'vêtements',
  corps: 'corps',
};

const deLaFamille = (famille: string): Mot[] => MOTS.filter((m) => m.theme === famille);

const genererMontre = (nbCartes: number, hasard: Hasard) => {
  const piocher = creerPioche(MOTS, hasard);
  return (): QuestionImagier => {
    const cible = piocher();
    const bonne = carteMot(cible);
    // Après le niveau facile, les autres images sont de la même famille : c'est plus précis
    const famille = cible.theme ? deLaFamille(cible.theme).filter((m) => m !== cible) : [];
    const reserve =
      nbCartes > 3 && famille.length >= nbCartes - 1 ? famille : MOTS.filter((m) => m !== cible);
    const autres = melanger(reserve, hasard)
      .slice(0, nbCartes - 1)
      .map(carteMot);
    return {
      type: 'montre',
      famille: null,
      modele: null,
      cartes: melanger([bonne, ...autres], hasard),
      bonne,
      images: true,
    };
  };
};

const genererIntrus = (nbCartes: number, hasard: Hasard) => {
  const familles = Object.keys(FAMILLES);
  const piocher = creerPioche(
    familles.filter((f) => deLaFamille(f).length >= nbCartes - 1),
    hasard,
  );
  return (): QuestionImagier => {
    const famille = piocher();
    const autres = melanger(deLaFamille(famille), hasard)
      .slice(0, nbCartes - 1)
      .map(carteMot);
    const bonne = carteMot(
      elementAuHasard(
        familles.filter((f) => f !== famille).flatMap((f) => deLaFamille(f)),
        hasard,
      ),
    );
    return {
      type: 'intrus',
      famille,
      modele: null,
      cartes: melanger([bonne, ...autres], hasard),
      bonne,
      images: true,
    };
  };
};

export const IMAGIER: Exercice<QuestionImagier, CarteMot, NiveauImagier, ModeImagier> = {
  id: 'imagier',
  titre: "L'imagier",
  emoji: '📚',
  categorie: 'lecture',
  classes: ['PS', 'MS', 'GS'],
  aide: "Enrichir le vocabulaire : retrouver un mot entendu, ou trouver l'intrus et nommer la famille (« les véhicules », « les vêtements »).",
  nbQuestions: 10,
  paroles: [
    ...Object.values(PHRASES),
    ...Object.keys(FAMILLES).map(paroleFamille),
    ...MOTS.map(paroleNom),
  ],
  modes: [
    { nom: '👉 Montre-moi…', type: 'montre', simple: true },
    { nom: "🕵️ Trouve l'intrus", type: 'intrus' },
  ],
  niveaux: [
    { nom: '⭐ Facile (3 images)', nbCartes: 3 },
    { nom: '⭐⭐ Moyen (4 images)', nbCartes: 4 },
    { nom: '⭐⭐⭐ Difficile (6 images)', nbCartes: 6 },
  ],

  creerGenerateur: ({ niveau: { nbCartes }, mode: { type } }, hasard) =>
    type === 'montre' ? genererMontre(nbCartes, hasard) : genererIntrus(nbCartes, hasard),

  consigne: ({ type, bonne }) =>
    type === 'montre'
      ? {
          ecrite: 'Montre-moi… (écoute bien 🔊)',
          parlee: [PHRASES.montreMoi, paroleNom(bonne.mot)],
        }
      : {
          ecrite: "Trouve l'intrus !",
          parlee: [PHRASES.intrusConsigne],
        },

  notion: ({ famille, bonne }) =>
    famille ? `la famille « ${NOMS_FAMILLES[famille]} »` : bonne.mot.nom,

  corriger({ type, famille, bonne }, carte) {
    const juste = carte === bonne;
    const nom = paroleNom(carte.mot);
    if (type === 'montre') {
      return {
        juste,
        paroles: juste
          ? [PHRASES.cestBien, nom]
          : [NON_CA_CEST, nom, PHRASES.montreMoi, paroleNom(bonne.mot)],
      };
    }
    return {
      juste,
      paroles: juste
        ? [nom, PHRASES.nestPasDeLaFamille, paroleFamille(famille!)]
        : [NON, nom, PHRASES.vaAvecLesAutres, ESSAIE_ENCORE],
    };
  },

  indice: ({ type, famille, bonne, cartes }, erreurs) => {
    const nommer = (question: Parole[]) =>
      direLesCartes(cartes, erreurs, ({ mot }) => paroleNom(mot), question);
    return type === 'montre'
      ? {
          ecrit: 'Écoute le nom de chaque image',
          etapes: nommer([PHRASES.montreMoi, paroleNom(bonne.mot)]),
        }
      : { ecrit: FAMILLES[famille!], etapes: nommer([paroleFamille(famille!)]) };
  },

  seuilIndice: ({ cartes }) => seuilSelonChoix(cartes.length),
};
