import { Mot } from './mots';

/** Un son écrit de plusieurs façons : « pain » et « pinceau » commencent par la même syllabe. */
const VOYELLES: [ecriture: RegExp, son: string][] = [
  [/^(ain|ein|aim|in|im|un)(?![aeiouyéèêïnm])/, 'in'],
  [/^(an|am|en|em)(?![aeiouyéèêïnm])/, 'an'],
  [/^(on|om)(?![aeiouyéèêïnm])/, 'on'],
  [/^ien(?![aeiouyéèêïnm])/, 'ien'],
  [/^(eau|au|o|ô)(?![iu])/, 'o'],
  [/^oi/, 'oi'],
  [/^ou/, 'ou'],
  [/^eu/, 'eu'],
  [/^(ai|ei|è|ê)/, 'è'],
  [/^(é|ez)/, 'é'],
  [/^[aâà]/, 'a'],
  [/^e/, 'e'],
  [/^[iïy]/, 'i'],
  [/^[uû]/, 'u'],
];

/** Les lettres qui écrivent un seul son : « ch » en est un, « cr » en fait deux. */
const CONSONNE = /^(ch|ph|qu|gu(?=[eiéèy])|[bcdfgjklmnpqrstvwxz])/;

const premiereVoyelle = ({ mot }: Mot): string | undefined => {
  const suite = mot.toLowerCase().replace(CONSONNE, '');
  return VOYELLES.find(([ecriture]) => ecriture.test(suite))?.[1];
};

/** Vrai pour une consonne suivie d'une voyelle, comme « mouton », et faux pour « crocodile ». */
export const debutSimple = (mot: Mot): boolean =>
  CONSONNE.test(mot.mot.toLowerCase()) && premiereVoyelle(mot) !== undefined;

/** « chat » et « chapeau » partagent toute leur première syllabe, « chat » et « chien » non. */
export const memePremiereSyllabe = (a: Mot, b: Mot): boolean =>
  a.debut === b.debut && premiereVoyelle(a) === premiereVoyelle(b);
