import { paroleNom } from '../donnees/mots';
import {
  MOTS_DEBUT,
  paroleSyllabe,
  Syllabe,
  SYLLABES_COMPLEXES,
  SYLLABES_FACILES,
  SYLLABES_SIMPLES,
} from '../donnees/syllabes';
import { Carte, QuestionCartes } from '../moteur/cartes';
import { Exercice, Mode, Niveau, Parole } from '../moteur/exercice';
import { creerPioche, elementAuHasard, Hasard, melanger } from '../moteur/hasard';
import { direLesCartes, ERREURS_AVANT_INDICE, lentement, seuilSelonChoix } from '../moteur/indice';
import { ECOUTE_LENTEMENT, ESSAIE_ENCORE, NON, NON_CA_CEST } from '../moteur/paroles';

const PHRASES = {
  trouveLaSyllabe: { cle: 'trouve-la-syllabe', texte: 'Trouve la syllabe' },
  assemble: { cle: 'assemble-la-syllabe', texte: 'Assemble les lettres pour écrire' },
  lisLaSyllabe: {
    cle: 'lis-la-syllabe',
    texte: "Lis la syllabe, puis trouve l'image qui commence pareil.",
  },
  cestLaSyllabe: { cle: 'cest-la-syllabe', texte: "C'est la syllabe" },
  ecouteEncore: { cle: 'ecoute-encore', texte: 'Écoute encore :' },
  commencePar: { cle: 'commence-par', texte: 'commence par' },
};

interface NiveauLire extends Niveau {
  syllabes: readonly Syllabe[];
  nbCartes: number;
  /** Les autres cartes ont une lettre en commun avec la bonne : il faut tout lire. */
  ressemblantes: boolean;
}

type TypeLire = 'ecoute' | 'assemble' | 'image';

interface ModeLire extends Mode {
  type: TypeLire;
}

/** Une syllabe écrite ou une image, avec ce qu'on dit quand l'enfant la touche. */
interface CarteLire extends Carte {
  parole: Parole;
}

export interface QuestionAssembler {
  type: 'assemble';
  syllabe: Syllabe;
  /** Les deux morceaux de la syllabe et des intrus, mélangés. */
  tuiles: string[];
}

export interface QuestionChoisir extends QuestionCartes<CarteLire> {
  type: 'ecoute' | 'image';
  syllabe: Syllabe;
}

export type QuestionLire = QuestionAssembler | QuestionChoisir;

const carteSyllabe = ({ texte }: Syllabe): CarteLire => ({
  affichage: texte,
  parole: paroleSyllabe(texte),
});

const uniques = (textes: readonly string[]): string[] => [...new Set(textes)];

const motsDe = (texte: string) => MOTS_DEBUT.filter((m) => m.debut === texte);

/** Lire « ma », puis choisir entre plusieurs syllabes écrites. */
const creerEcoute = (syllabe: Syllabe, niveau: NiveauLire, hasard: Hasard): QuestionChoisir => {
  const autres = niveau.syllabes.filter(
    (s) =>
      s !== syllabe &&
      (s.consonne === syllabe.consonne || s.voyelle === syllabe.voyelle) === niveau.ressemblantes,
  );
  const bonne = carteSyllabe(syllabe);
  const intrus = melanger(autres, hasard).slice(0, niveau.nbCartes - 1);
  return {
    type: 'ecoute',
    syllabe,
    modele: null,
    cartes: melanger([bonne, ...intrus.map(carteSyllabe)], hasard),
    bonne,
    images: false,
  };
};

/** Écrire la syllabe entendue, en choisissant ses deux morceaux dans l'ordre. */
const creerAssemble = (syllabe: Syllabe, niveau: NiveauLire, hasard: Hasard): QuestionAssembler => {
  const { consonne, voyelle } = syllabe;
  const intrus = (morceaux: string[], bon: string, combien: number) =>
    melanger(
      uniques(morceaux).filter((m) => m !== bon),
      hasard,
    ).slice(0, combien);
  return {
    type: 'assemble',
    syllabe,
    tuiles: melanger(
      [
        consonne,
        voyelle,
        ...intrus(
          niveau.syllabes.map((s) => s.consonne),
          consonne,
          niveau.nbCartes - 2,
        ),
        ...intrus(
          niveau.syllabes.map((s) => s.voyelle),
          voyelle,
          1,
        ),
      ],
      hasard,
    ),
  };
};

/** Lire seul, sans entendre la syllabe, et prouver qu'on a compris en trouvant l'image. */
const creerImage = (syllabe: Syllabe, niveau: NiveauLire, hasard: Hasard): QuestionChoisir => {
  const carte = ({ mot }: (typeof MOTS_DEBUT)[number]): CarteLire => ({
    affichage: mot.emoji,
    parole: paroleNom(mot),
  });
  const jouees = new Set(niveau.syllabes.map((s) => s.texte));
  const autres = MOTS_DEBUT.filter((m) => m.debut !== syllabe.texte && jouees.has(m.debut));
  const bonne = carte(elementAuHasard(motsDe(syllabe.texte), hasard));
  const intrus = melanger(autres, hasard).slice(0, niveau.nbCartes - 1);
  return {
    type: 'image',
    syllabe,
    modele: { texte: syllabe.texte, image: false },
    cartes: melanger([bonne, ...intrus.map(carte)], hasard),
    bonne,
    images: true,
  };
};

const CREATEURS = { ecoute: creerEcoute, assemble: creerAssemble, image: creerImage };

/** La réponse est une carte, ou, quand on assemble, la syllabe écrite ou la mauvaise lettre. */
export const LIRE_SYLLABES: Exercice<QuestionLire, Carte | string, NiveauLire, ModeLire> = {
  id: 'lire-syllabes',
  titre: 'Lire des syllabes',
  emoji: '🧩',
  categorie: 'lecture',
  classes: ['CP'],
  aide: 'Assembler deux sons pour lire : « m » et « a » font « ma ». Fais durer le premier : « mmma ».',
  nbQuestions: 10,
  paroles: [
    ...Object.values(PHRASES),
    ...[...SYLLABES_SIMPLES, ...SYLLABES_COMPLEXES].map((s) => paroleSyllabe(s.texte)),
    ...MOTS_DEBUT.map(({ mot }) => paroleNom(mot)),
  ],
  modes: [
    { nom: "👂 J'écoute", type: 'ecoute', simple: true },
    { nom: "🧩 J'assemble", type: 'assemble' },
    { nom: '🖼️ Je lis sans aide', type: 'image' },
  ],
  niveaux: [
    {
      nom: '⭐ Facile (la, mi, ro…)',
      syllabes: SYLLABES_FACILES,
      nbCartes: 3,
      ressemblantes: false,
    },
    {
      nom: '⭐⭐ Moyen (avec p, t, d, b)',
      syllabes: SYLLABES_SIMPLES,
      nbCartes: 4,
      ressemblantes: true,
    },
    {
      nom: '⭐⭐⭐ Difficile (chou, roi…)',
      syllabes: SYLLABES_COMPLEXES,
      nbCartes: 4,
      ressemblantes: true,
    },
  ],

  creerGenerateur({ niveau, mode: { type } }, hasard) {
    const jouables =
      type === 'image'
        ? niveau.syllabes.filter((s) => motsDe(s.texte).length > 0)
        : niveau.syllabes;
    const piocher = creerPioche(jouables, hasard);
    return () => CREATEURS[type](piocher(), niveau, hasard);
  },

  consigne({ type, syllabe }) {
    const parole = paroleSyllabe(syllabe.texte);
    switch (type) {
      case 'ecoute':
        return {
          ecrite: 'Écoute et trouve la syllabe !',
          parlee: [PHRASES.trouveLaSyllabe, parole],
        };
      case 'assemble':
        return {
          ecrite: 'Écoute et assemble la syllabe !',
          parlee: [PHRASES.assemble, parole],
        };
      case 'image':
        // Dire la syllabe donnerait la réponse : c'est à l'enfant de la lire
        return {
          ecrite: "Lis, puis trouve l'image qui commence pareil :",
          parlee: [PHRASES.lisLaSyllabe],
        };
    }
  },

  notion: ({ syllabe }) => `la syllabe ${syllabe.texte}`,

  corriger(question, reponse) {
    const parole = paroleSyllabe(question.syllabe.texte);
    if (question.type === 'assemble') {
      return reponse === question.syllabe.texte
        ? { juste: true, paroles: [PHRASES.cestLaSyllabe, parole] }
        : { juste: false, paroles: [NON, PHRASES.ecouteEncore, parole] };
    }
    if (reponse !== question.bonne) {
      const { parole: choisie } = reponse as CarteLire;
      return { juste: false, paroles: [NON_CA_CEST, choisie, ESSAIE_ENCORE] };
    }
    return {
      juste: true,
      paroles:
        question.type === 'image'
          ? [question.bonne.parole, PHRASES.commencePar, parole]
          : [PHRASES.cestLaSyllabe, parole],
    };
  },

  indice(question, erreurs) {
    const parole = lentement(paroleSyllabe(question.syllabe.texte));
    const ecoute = { paroles: [ECOUTE_LENTEMENT, parole] };
    if (question.type === 'assemble') {
      const { consonne, voyelle } = question.syllabe;
      return { ecrit: `D'abord ${consonne}, puis ${voyelle}`, etapes: [ecoute] };
    }
    if (question.type === 'image') {
      return { ecrit: `Écoute la syllabe : ${question.syllabe.texte}`, etapes: [ecoute] };
    }
    return {
      ecrit: 'Écoute chaque syllabe',
      etapes: direLesCartes<Carte>(
        question.cartes,
        erreurs as Carte[],
        (carte) => lentement((carte as CarteLire).parole),
        [PHRASES.trouveLaSyllabe, parole],
      ),
    };
  },

  seuilIndice: (question) =>
    question.type === 'assemble' ? ERREURS_AVANT_INDICE : seuilSelonChoix(question.cartes.length),
};
