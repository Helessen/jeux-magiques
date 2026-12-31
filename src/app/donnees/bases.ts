/**
 * Pour chaque jeu, ceux qui entraînent ce qu'il demande déjà de savoir faire, du plus proche au
 * plus lointain. Compter « 5 pommes » chez le marchand demande par exemple de connaître les nombres.
 */
export const BASES: Readonly<Record<string, readonly string[]>> = {
  // Langage et lecture
  memory: ['pareil'],
  lettres: ['pareil', 'memory'],
  tracer: ['formes'],
  syllabes: ['cris', 'imagier'],
  'son-debut': ['syllabes', 'cris'],
  'lettre-son': ['lettres', 'son-debut', 'syllabes'],
  'lire-syllabes': ['lettre-son', 'lettres', 'syllabes'],
  'lire-mot': ['lettre-son', 'son-debut', 'syllabes'],
  prenom: ['mon-prenom', 'pareil'],
  // Mathématiques
  combien: ['petits-nombres'],
  plus: ['petits-nombres', 'tailles'],
  collier: ['couleurs', 'pareil'],
  boite10: ['combien', 'petits-nombres'],
  marchand: ['combien', 'petits-nombres'],
  chemin: ['petits-nombres', 'combien'],
  calculs: ['boite10', 'combien'],
  dizaines: ['boite10', 'combien'],
};
