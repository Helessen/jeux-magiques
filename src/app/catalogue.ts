import { Type } from '@angular/core';
import { BOITE_10 } from './exercices/boite10';
import { CALCULS } from './exercices/calculs';
import { OU_EST_LE_CHAT } from './exercices/chat';
import { CHEMIN } from './exercices/chemin';
import { COLLIER } from './exercices/collier';
import { COMBIEN } from './exercices/combien';
import { LES_COULEURS } from './exercices/couleurs';
import { CRIS_ANIMAUX } from './exercices/cris';
import { DIZAINES } from './exercices/dizaines';
import { LES_FORMES } from './exercices/formes';
import { IMAGIER } from './exercices/imagier';
import { LETTRE_SON } from './exercices/lettre-son';
import { LETTRES } from './exercices/lettres';
import { LIRE_MOT } from './exercices/lire-mot';
import { LIRE_SYLLABES } from './exercices/lire-syllabes';
import { MARCHAND } from './exercices/marchand';
import { MEMORY } from './exercices/memory';
import { MON_PRENOM } from './exercices/mon-prenom';
import { PAREIL } from './exercices/pareil';
import { PETITS_NOMBRES } from './exercices/petits-nombres';
import { PLUS } from './exercices/plus';
import { PRENOM_EN_MORCEAUX } from './exercices/prenom';
import { SON_DEBUT } from './exercices/son-debut';
import { SYLLABES } from './exercices/syllabes';
import { TAILLES } from './exercices/tailles';
import { TRACER } from './exercices/tracer';
import { TRAITS } from './exercices/traits';
import { Exercice } from './moteur/exercice';
import { sansEmoji } from './moteur/texte';
import { VueBoites } from './vues/vue-boites';
import { VueCalculs } from './vues/vue-calculs';
import { VueCartes } from './vues/vue-cartes';
import { VueChat } from './vues/vue-chat';
import { VueChemin } from './vues/vue-chemin';
import { VueCollier } from './vues/vue-collier';
import { VueCombien } from './vues/vue-combien';
import { VueCompleter } from './vues/vue-completer';
import { VueDizaines } from './vues/vue-dizaines';
import { VueFigures } from './vues/vue-figures';
import { VueLireMot } from './vues/vue-lire-mot';
import { VueLireSyllabes } from './vues/vue-lire-syllabes';
import { VueMarchand } from './vues/vue-marchand';
import { VueMemory } from './vues/vue-memory';
import { VueMonPrenom } from './vues/vue-mon-prenom';
import { VuePareil } from './vues/vue-pareil';
import { VuePetitsNombres } from './vues/vue-petits-nombres';
import { VuePlus } from './vues/vue-plus';
import { VuePrenom } from './vues/vue-prenom';
import { VueSyllabes } from './vues/vue-syllabes';
import { VueTailles } from './vues/vue-tailles';
import { VueTracer } from './vues/vue-tracer';
import { VueTraits } from './vues/vue-traits';

/** Un jeu = ses règles (un exercice du moteur) + sa façon de s'afficher (un composant). */
export interface Jeu {
  exercice: Exercice;
  vue: Type<unknown>;
}

/** Pour ajouter un jeu au menu, il suffit d'ajouter une ligne ici. */
export const JEUX: readonly Jeu[] = [
  { exercice: LES_COULEURS, vue: VueFigures },
  { exercice: MON_PRENOM, vue: VueMonPrenom },
  { exercice: PAREIL, vue: VuePareil },
  { exercice: CRIS_ANIMAUX, vue: VueCartes },
  { exercice: MEMORY, vue: VueMemory },
  { exercice: LETTRES, vue: VueCartes },
  { exercice: TRACER, vue: VueTracer },
  { exercice: SYLLABES, vue: VueSyllabes },
  { exercice: SON_DEBUT, vue: VueCartes },
  { exercice: LETTRE_SON, vue: VueBoites },
  { exercice: LIRE_SYLLABES, vue: VueLireSyllabes },
  { exercice: LIRE_MOT, vue: VueLireMot },
  { exercice: PRENOM_EN_MORCEAUX, vue: VuePrenom },
  { exercice: IMAGIER, vue: VueCartes },
  { exercice: LES_FORMES, vue: VueFigures },
  { exercice: PETITS_NOMBRES, vue: VuePetitsNombres },
  { exercice: TRAITS, vue: VueTraits },
  { exercice: TAILLES, vue: VueTailles },
  { exercice: OU_EST_LE_CHAT, vue: VueChat },
  { exercice: COMBIEN, vue: VueCombien },
  { exercice: BOITE_10, vue: VueCompleter },
  { exercice: MARCHAND, vue: VueMarchand },
  { exercice: PLUS, vue: VuePlus },
  { exercice: COLLIER, vue: VueCollier },
  { exercice: CHEMIN, vue: VueChemin },
  { exercice: CALCULS, vue: VueCalculs },
  { exercice: DIZAINES, vue: VueDizaines },
];

/** Le titre d'un jeu, suivi de son mode s'il en a plusieurs. */
export const nomDuJeu = (id: string, mode: string | null = null): string => {
  const titre = JEUX.find((jeu) => jeu.exercice.id === id)?.exercice.titre ?? id;
  return mode ? `${titre} : ${sansEmoji(mode)}` : titre;
};
