import { Parole } from '../../moteur/exercice';

export interface Groupe {
  titre: string;
  conseil?: string;
  paroles: Parole[];
}

/** L'ordre compte : une parole va dans le premier groupe dont la clé correspond. */
const GROUPES: { titre: string; cles: RegExp; conseil?: string }[] = [
  {
    titre: 'Pour commencer : les bravos, le prénom et la famille',
    cles: /^(bravo|ecrit)-/,
    conseil: "Peu de phrases, et l'enfant les entend souvent.",
  },
  {
    titre: 'La fin de partie',
    cles: /^(fin-|tu-as-trouve$|du-premier-coup$)/,
    conseil:
      'Le nombre dit entre « Tu as trouvé » et « du premier coup » est dans « Les nombres », juste en dessous.',
  },
  {
    titre: 'Les nombres',
    cles: /^nombre-/,
    conseil: 'Ils servent dans plusieurs jeux, et à la fin de chaque partie.',
  },
  { titre: 'Le nom des lettres', cles: /^lettre-(?!son)/, conseil: 'Dis « bé », « effe »…' },
  {
    titre: 'Les sons du début et de la fin des mots',
    cles: /^son-/,
    conseil:
      'Dis seulement le son, sans le mot : « llll » pour le début de lapin, « on » pour la fin de cochon.',
  },
  { titre: 'Les syllabes', cles: /^syllabe-/ },
  {
    titre: 'Le jeu du château',
    cles: /^chateau-/,
    conseil: "Des phrases courtes et vives : c'est une aventure.",
  },
  { titre: 'Les phrases des jeux', cles: /^(?!mot-|nom-|pluriel-|couleur-)/ },
  { titre: 'Les couleurs et les courses du marchand', cles: /^(couleur|pluriel)-/ },
  { titre: 'Les mots seuls', cles: /^mot-/ },
  { titre: 'Les mots avec « le » ou « la »', cles: /^nom-/ },
];

/** Range tout ce que les jeux peuvent dire, sans doublon, en commençant par le plus utile. */
export const grouperParoles = (paroles: readonly Parole[]): Groupe[] => {
  const groupes: Groupe[] = GROUPES.map(({ titre, conseil }) => ({ titre, conseil, paroles: [] }));
  for (const parole of new Map(paroles.map((p) => [p.cle, p])).values()) {
    groupes[GROUPES.findIndex(({ cles }) => cles.test(parole.cle))].paroles.push(parole);
  }
  return groupes;
};
