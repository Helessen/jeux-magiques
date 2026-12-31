import { Exercice } from '../moteur/exercice';
import { debutDuJour, positionDansSemaine } from './dates';
import { JeuSuivi } from './points';
import { Seance } from './seance';
import { compter, taux } from './statistiques';

/** Au-delà, le graphique ne serait plus lisible : seules les dernières semaines sont montrées. */
const SEMAINES_MAX = 12;
const SEMAINES_MIN = 4;
/** En dessous, une seule erreur ferait bouger la courbe de façon trompeuse. */
const QUESTIONS_MINIMUM = 5;
const PARTIES_MINIMUM = 4;
const PARTIES_COMPAREES = 3;
const ECART_NOTABLE = 0.1;

export interface Semaine {
  lundi: Date;
  /** La part de questions trouvées du premier coup, ou null si l'enfant a trop peu joué. */
  reussite: number | null;
}

export type Tendance = 'progresse' | 'stable' | 'difficile';

export interface EvolutionJeu {
  exercice: string;
  mode: string | null;
  niveaux: { avant: string; maintenant: string };
  /** La réussite des premières parties, puis des dernières. */
  avant: number;
  maintenant: number;
  tendance: Tendance;
}

export interface Evolution {
  domaines: Record<Exercice['categorie'], Semaine[]>;
  jeux: EvolutionJeu[];
}

const lundiDe = (date: Date): Date => debutDuJour(date, -positionDansSemaine(date));

const parSemaine = (seances: readonly Seance[], aujourdHui: Date): Semaine[] => {
  const cetteSemaine = lundiDe(aujourdHui);
  const premier = lundiDe(new Date(Math.min(aujourdHui.getTime(), ...seances.map((s) => s.debut))));
  const ecoulees = Math.round((cetteSemaine.getTime() - premier.getTime()) / (7 * 86_400_000)) + 1;
  const nombre = Math.min(SEMAINES_MAX, Math.max(SEMAINES_MIN, ecoulees));
  return Array.from({ length: nombre }, (_, i) => {
    const lundi = debutDuJour(cetteSemaine, 7 * (i + 1 - nombre));
    const fin = debutDuJour(lundi, 7).getTime();
    const compte = compter(seances.filter((s) => s.debut >= lundi.getTime() && s.debut < fin));
    return { lundi, reussite: compte.questions < QUESTIONS_MINIMUM ? null : taux(compte) };
  });
};

/** Le niveau passe avant la réussite : un niveau plus difficile fait souvent baisser les scores. */
const comparer = (rangs: [number, number], avant: number, maintenant: number): Tendance => {
  if (rangs[0] !== rangs[1]) return rangs[1] > rangs[0] ? 'progresse' : 'difficile';
  // Une marge, car 80 % - 70 % ne tombe pas tout à fait sur 10 % en virgule flottante
  const ecart = maintenant - avant;
  if (Math.abs(ecart) < ECART_NOTABLE - 1e-9) return 'stable';
  return ecart > 0 ? 'progresse' : 'difficile';
};

/** Comment les résultats de l'enfant ont changé, par domaine et par jeu. */
export const calculerEvolution = (
  seances: readonly Seance[],
  jeux: readonly JeuSuivi[],
  aujourdHui = new Date(),
): Evolution => {
  const jouees = seances.filter((s) => s.resultats.length > 0).sort((a, b) => a.debut - b.debut);
  const duDomaine = (categorie: Exercice['categorie']) => {
    const ids = jeux.filter((jeu) => jeu.categorie === categorie).map((jeu) => jeu.id);
    return parSemaine(
      jouees.filter((s) => ids.includes(s.exercice)),
      aujourdHui,
    );
  };
  const evolutions = jeux.flatMap((jeu) => {
    const duJeu = jouees.filter((s) => s.exercice === jeu.id);
    return [...new Set(duJeu.map((s) => s.mode))].flatMap((mode): EvolutionJeu[] => {
      const parties = duJeu.filter((s) => s.mode === mode);
      if (parties.length < PARTIES_MINIMUM) return [];
      const nombre = Math.min(PARTIES_COMPAREES, Math.floor(parties.length / 2));
      const avant = taux(compter(parties.slice(0, nombre)));
      const maintenant = taux(compter(parties.slice(-nombre)));
      const niveaux = { avant: parties[0].niveau, maintenant: parties.at(-1)!.niveau };
      const rang = (nom: string) => jeu.niveaux.findIndex((n) => n.nom === nom);
      const rangs: [number, number] = [rang(niveaux.avant), rang(niveaux.maintenant)];
      const tendance = comparer(rangs, avant, maintenant);
      return [{ exercice: jeu.id, mode, niveaux, avant, maintenant, tendance }];
    });
  });
  return {
    domaines: { lecture: duDomaine('lecture'), maths: duDomaine('maths') },
    jeux: evolutions,
  };
};
