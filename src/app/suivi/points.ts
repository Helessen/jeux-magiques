import { Classe, niveauxPour } from '../moteur/classe';
import { Exercice } from '../moteur/exercice';
import { Seance } from './seance';
import { Seuils, seuilsDuNiveau } from './seuils';
import { compter, Compte, taux } from './statistiques';

/** Les points à travailler se calculent sur un mois : une semaine donne souvent trop peu de parties. */
export const JOURS_OBSERVES = 30;
/** En dessous, quelques erreurs suffiraient à changer la conclusion. */
export const PARTIES_MINIMUM = 3;
export const QUESTIONS_MINIMUM = 20;
const QUESTIONS_MINIMUM_JEU = 8;
/** Une difficulté dure si elle est encore là après trois parties, jouées sur au moins deux jours. */
const PARTIES_RECENTES = 3;
const JOURS_ENTRAINEMENT = 2;

/** Ce qu'il faut savoir d'un jeu pour juger des résultats. */
export type JeuSuivi = Pick<Exercice, 'id' | 'categorie' | 'niveaux' | 'classes'> &
  Partial<Pick<Exercice, 'modes'>>;

export type Etat = 'inconnu' | 'a-travailler' | 'en-progres' | 'a-l-aise';

export const NOMS_DOMAINES: Record<Exercice['categorie'], string> = {
  lecture: 'Langage et lecture',
  maths: 'Mathématiques',
};

export const NOMS_ETATS: Record<Etat, string> = {
  inconnu: 'Pas assez de parties',
  'a-travailler': 'À travailler',
  'en-progres': 'En bonne voie',
  'a-l-aise': "À l'aise",
};

export interface BilanJeu {
  id: string;
  etat: Etat;
  /** Vrai s'il reste difficile après plusieurs jours d'entraînement, dernières parties comprises. */
  persiste: boolean;
  /** Les questions prises en compte. */
  compte: Compte;
}

export interface BilanDomaine {
  categorie: Exercice['categorie'];
  etat: Etat;
  compte: Compte;
  /** Les jeux déjà joués, du moins réussi au plus réussi. */
  jeux: BilanJeu[];
}

/** Une marge, car une moyenne de seuils ne tombe pas toujours juste en virgule flottante. */
const MARGE = 1e-9;

/** Les seuils qui conviennent à ces parties, en proportion des questions de chaque niveau. */
const seuilsMoyens = (
  seances: readonly Seance[],
  jeux: readonly JeuSuivi[],
  base: Seuils,
): Seuils => {
  let questions = 0;
  const total: Seuils = { travailler: 0, aisance: 0 };
  for (const { exercice, niveau, resultats } of seances) {
    const niveaux = jeux.find((jeu) => jeu.id === exercice)?.niveaux;
    const seuils = seuilsDuNiveau(
      base,
      niveaux?.find((n) => n.nom === niveau),
    );
    questions += resultats.length;
    total.travailler += seuils.travailler * resultats.length;
    total.aisance += seuils.aisance * resultats.length;
  }
  if (questions === 0) return base;
  return { travailler: total.travailler / questions, aisance: total.aisance / questions };
};

const juger = (seances: readonly Seance[], jeux: readonly JeuSuivi[], base: Seuils): Etat => {
  const { travailler, aisance } = seuilsMoyens(seances, jeux, base);
  const reussite = taux(compter(seances)) + MARGE;
  if (reussite < travailler) return 'a-travailler';
  return reussite < aisance ? 'en-progres' : 'a-l-aise';
};

/**
 * Le niveau automatique monte quand l'enfant réussit : des erreurs au plus haut niveau montrent
 * qu'il a bien avancé, et non qu'il a du mal. Ces parties-là ne comptent pas.
 */
const estAuSommet = (
  { automatique, niveau }: Seance,
  { niveaux }: JeuSuivi,
  classe: Classe | undefined,
): boolean => {
  const sommet = niveauxPour(niveaux, classe).length - 1;
  return !!automatique && sommet > 0 && niveaux.findIndex((n) => n.nom === niveau) >= sommet;
};

const dure = (seances: readonly Seance[], jeu: JeuSuivi, base: Seuils): boolean => {
  const jours = new Set(seances.map((s) => new Date(s.debut).toDateString()));
  const recentes = [...seances].sort((a, b) => a.debut - b.debut).slice(-PARTIES_RECENTES);
  return (
    recentes.length === PARTIES_RECENTES &&
    jours.size >= JOURS_ENTRAINEMENT &&
    juger(recentes, [jeu], base) === 'a-travailler'
  );
};

const bilanDuJeu = (
  jeu: JeuSuivi,
  seances: readonly Seance[],
  base: Seuils,
  classe: Classe | undefined,
): BilanJeu => {
  const comptees = seances.filter((s) => !estAuSommet(s, jeu, classe));
  const compte = compter(comptees);
  const derniere = seances.reduce((a, b) => (a.debut > b.debut ? a : b));
  let etat: Etat = 'inconnu';
  if (estAuSommet(derniere, jeu, classe)) etat = 'a-l-aise';
  else if (compte.questions >= QUESTIONS_MINIMUM_JEU) etat = juger(comptees, [jeu], base);
  return {
    id: jeu.id,
    etat,
    persiste: etat === 'a-travailler' && dure(seances, jeu, base),
    compte,
  };
};

/** Où en est l'enfant en lecture et en mathématiques. Ce sont des résultats de jeux, rien de plus. */
export const bilanParDomaine = (
  seances: readonly Seance[],
  jeux: readonly JeuSuivi[],
  seuils: Seuils,
  classe?: Classe,
): BilanDomaine[] =>
  (['lecture', 'maths'] as const).map((categorie) => {
    const bilans: BilanJeu[] = [];
    const duDomaine: Seance[] = [];
    const comptees: Seance[] = [];
    for (const jeu of jeux.filter((j) => j.categorie === categorie)) {
      const duJeu = seances.filter((s) => s.exercice === jeu.id && s.resultats.length > 0);
      if (duJeu.length === 0) continue;
      bilans.push(bilanDuJeu(jeu, duJeu, seuils, classe));
      duDomaine.push(...duJeu);
      comptees.push(...duJeu.filter((s) => !estAuSommet(s, jeu, classe)));
    }
    const compte = compter(comptees);
    let etat: Etat = 'inconnu';
    if (duDomaine.length >= PARTIES_MINIMUM && compter(duDomaine).questions >= QUESTIONS_MINIMUM) {
      // Presque tout au plus haut niveau : il reste trop peu de questions pour parler de difficulté
      etat = compte.questions < QUESTIONS_MINIMUM_JEU ? 'a-l-aise' : juger(comptees, jeux, seuils);
    }
    return {
      categorie,
      etat,
      compte,
      jeux: bilans.sort((a, b) => taux(a.compte) - taux(b.compte)),
    };
  });

/** Les jeux à travailler, du moins réussi au plus réussi. */
export const jeuxATravailler = (domaine: BilanDomaine): BilanJeu[] =>
  domaine.jeux.filter((jeu) => jeu.etat === 'a-travailler');
