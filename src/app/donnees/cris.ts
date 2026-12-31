import { Parole } from '../moteur/exercice';
import { MOTS, paroleNom } from './mots';

/** Un animal et son cri. D'où vient chaque son : voir public/cris/SOURCES.md. */
export interface Cri {
  nom: string;
  emoji: string;
  parole: Parole;
  cri: Parole;
}

/** Le texte n'est lu que si le son ne peut pas être joué. */
const cri = (animal: string, texte: string): Parole => ({
  cle: `cri-${animal}`,
  texte,
  fichier: `cris/${animal}.mp3`,
});

const deLaBanque = (animal: string, texte: string): Cri => {
  const mot = MOTS.find((m) => m.mot === animal)!;
  return { nom: mot.nom, emoji: mot.emoji, parole: paroleNom(mot), cri: cri(animal, texte) };
};

/** Du cri le plus connu au moins connu : les niveaux prennent les premiers. */
export const CRIS: readonly Cri[] = [
  deLaBanque('chien', 'Ouaf ! Ouaf !'),
  deLaBanque('chat', 'Miaou !'),
  deLaBanque('vache', 'Meuh !'),
  deLaBanque('mouton', 'Bêêê !'),
  {
    nom: 'le coq',
    emoji: '🐓',
    parole: { cle: 'nom-coq', texte: 'le coq' },
    cri: cri('coq', 'Cocorico !'),
  },
  deLaBanque('cochon', 'Groin ! Groin !'),
  deLaBanque('oiseau', 'Cui, cui !'),
  deLaBanque('poule', 'Cot, cot, codec !'),
];

/** Leurs images se ressemblent trop pour être proposées ensemble. */
export const SOSIES: Record<string, string> = { 'le coq': 'la poule', 'la poule': 'le coq' };
