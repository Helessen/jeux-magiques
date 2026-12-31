import { Difficulte, ETAPES, Resultat, SauvegardeChateau } from './histoire';

const DIFFICULTES: Record<Difficulte, string> = { 0: 'facile', 1: 'moyen', 2: 'difficile' };

export interface LigneBilan {
  id: string;
  emoji: string;
  titre: string;
  reussies: number;
  questions: number;
  /** Ce qui n'a pas été trouvé du premier coup. */
  aRevoir: string[];
}

export interface BilanChateau {
  resume: string;
  lignes: LigneBilan[];
}

/** Ce que l'adulte lit de l'histoire en cours, ou de la dernière. */
export const faireBilan = ({
  difficulte,
  atteinte,
  resultats,
}: SauvegardeChateau): BilanChateau => {
  const avancee =
    atteinte === ETAPES.length
      ? 'Château pris'
      : `${atteinte} ${atteinte > 1 ? 'épreuves gagnées' : 'épreuve gagnée'} sur ${ETAPES.length}`;
  return {
    resume: `${avancee}, niveau ${DIFFICULTES[difficulte]}.`,
    lignes: ETAPES.flatMap(({ id, emoji, titre }) => {
      const obtenus: readonly Resultat[] = resultats[id] ?? [];
      if (obtenus.length === 0) return [];
      const ratees = obtenus.filter((r) => r.erreurs > 0);
      return [
        {
          id,
          emoji,
          titre,
          reussies: obtenus.length - ratees.length,
          questions: obtenus.length,
          aRevoir: [...new Set(ratees.map((r) => r.notion))],
        },
      ];
    }),
  };
};
