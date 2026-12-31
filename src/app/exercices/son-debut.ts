import { Mot, MOTS, paroleMot, paroleNom } from '../donnees/mots';
import { debutSimple, memePremiereSyllabe } from '../donnees/premier-son';
import { QuestionCartes } from '../moteur/cartes';
import { Exercice, Mode, Niveau, Parole } from '../moteur/exercice';
import { creerPioche, elementAuHasard, melanger } from '../moteur/hasard';
import { direLesCartes, lentement, seuilSelonChoix } from '../moteur/indice';
import { ECOUTE_LENTEMENT, ESSAIE_ENCORE, ET, NON_CA_CEST } from '../moteur/paroles';
import { slug } from '../moteur/texte';
import { carteMot, CarteMot, sonsProches } from './cartes-mots';

const PHRASES = {
  debutConsigne: { cle: 'trouve-commence-comme', texte: 'Trouve le mot qui commence comme' },
  rimeConsigne: { cle: 'trouve-finit-par', texte: 'Trouve le mot qui finit par ce son :' },
  commencentPareil: { cle: 'commencent-pareil', texte: 'commencent pareil !' },
  finissentPareil: { cle: 'finissent-pareil', texte: 'finissent pareil !' },
};

interface NiveauSons extends Niveau {
  nbCartes: number;
  eviterProches: boolean;
}

type Position = 'debut' | 'rime';

interface ModeSons extends Mode {
  position: Position;
}

export interface QuestionSons extends QuestionCartes<CarteMot> {
  position: Position;
  reference: Mot;
}

/** Au début, seulement des sons simples : pas de « crocodile », où deux consonnes se suivent. */
const JOUABLES: Record<Position, readonly Mot[]> = {
  debut: MOTS.filter(debutSimple),
  rime: MOTS.filter((m) => m.rime !== null),
};

/** Au début, « chapeau » et « chat » se ressemblent trop : ils partagent toute une syllabe. */
const memeSon = (reference: Mot, position: Position): Mot[] =>
  JOUABLES[position].filter(
    (m) =>
      m !== reference &&
      m[position] === reference[position] &&
      !(position === 'debut' && memePremiereSyllabe(m, reference)),
  );

/** Pour la fin, un mot par son, toujours le même : c'est lui que cite la phrase à enregistrer. */
const FINS = JOUABLES.rime.filter(
  (m, i, mots) => mots.findIndex((autre) => autre.rime === m.rime) === i,
);

/** Les mots qui partagent leur son avec au moins un autre. */
const references = (position: Position): Mot[] =>
  (position === 'rime' ? FINS : JOUABLES.debut).filter((m) => memeSon(m, position).length > 0);

/** Un enregistrement dit seulement le son, « on ». La voix de l'appareil n'en est pas capable. */
const paroleSonFinal = ({ mot, rime }: Mot): Parole => ({
  cle: `son-fin-${slug(rime!)}`,
  texte: `comme à la fin du mot ${mot}`,
});

const question = ({ position, reference }: QuestionSons): Parole[] =>
  position === 'debut'
    ? [PHRASES.debutConsigne, paroleMot(reference)]
    : [PHRASES.rimeConsigne, paroleSonFinal(reference)];

export const SON_DEBUT: Exercice<QuestionSons, CarteMot, NiveauSons, ModeSons> = {
  id: 'son-debut',
  titre: 'Le son du début',
  emoji: '🔍',
  categorie: 'lecture',
  classes: ['GS', 'CP'],
  aide: "Repérer le premier son d'un mot (ou le dernier : les rimes). C'est le son qui compte, pas la lettre : « cerise » commence comme « serpent ».",
  nbQuestions: 10,
  paroles: [
    ...Object.values(PHRASES),
    ...references('rime').map(paroleSonFinal),
    ...MOTS.filter((mot) => JOUABLES.debut.includes(mot) || JOUABLES.rime.includes(mot)).flatMap(
      (mot) => [paroleMot(mot), paroleNom(mot)],
    ),
  ],
  modes: [
    { nom: '👂 Le son du début', position: 'debut' },
    { nom: '🎵 Le son de la fin (rimes)', position: 'rime' },
  ],
  niveaux: [
    { nom: '⭐ Facile (3 images)', nbCartes: 3, eviterProches: true },
    { nom: '⭐⭐ Moyen (4 images)', nbCartes: 4, eviterProches: true },
    { nom: '⭐⭐⭐ Difficile (5 images)', nbCartes: 5, eviterProches: false },
  ],

  creerGenerateur({ niveau: { nbCartes, eviterProches }, mode: { position } }, hasard) {
    const piocher = creerPioche(references(position), hasard);
    return () => {
      const reference = piocher();
      const son = reference[position]!;
      const bonne = carteMot(elementAuHasard(memeSon(reference, position), hasard));
      const autresSons = JOUABLES[position].filter((m) => {
        const autre = m[position]!;
        return autre !== son && !(eviterProches && sonsProches(autre, son));
      });
      const intrus = melanger(autresSons, hasard)
        .slice(0, nbCartes - 1)
        .map(carteMot);
      return {
        position,
        reference,
        modele: { texte: reference.emoji, image: true },
        cartes: melanger([bonne, ...intrus], hasard),
        bonne,
        images: true,
      };
    };
  },

  consigne: (q) => ({
    ecrite:
      q.position === 'debut'
        ? 'Trouve le mot qui commence comme :'
        : 'Trouve le mot qui finit par ce son :',
    parlee: question(q),
  }),

  notion: ({ position, reference }) => `le son « ${reference[position]} »`,

  corriger: ({ position, reference, bonne }, carte) =>
    carte === bonne
      ? {
          juste: true,
          paroles: [
            paroleMot(reference),
            ET,
            paroleMot(bonne.mot),
            position === 'debut' ? PHRASES.commencentPareil : PHRASES.finissentPareil,
          ],
        }
      : { juste: false, paroles: [NON_CA_CEST, paroleNom(carte.mot), ESSAIE_ENCORE] },

  indice: (q, erreurs) => ({
    ecrit: q.position === 'debut' ? 'Écoute bien le début' : 'Écoute bien la fin',
    etapes: [
      { paroles: [ECOUTE_LENTEMENT, lentement(paroleMot(q.reference))] },
      ...direLesCartes(q.cartes, erreurs, ({ mot }) => lentement(paroleMot(mot)), question(q)),
    ],
  }),

  seuilIndice: ({ cartes }) => seuilSelonChoix(cartes.length),
};
