import { SOSIES } from '../donnees/cris';
import { AMBIGUES } from '../donnees/formes';
import { Exercice, Mode, Niveau } from '../moteur/exercice';
import { slug } from '../moteur/texte';
import { OU_EST_LE_CHAT } from './chat';
import { LES_COULEURS } from './couleurs';
import { CRIS_ANIMAUX } from './cris';
import { LES_FORMES } from './formes';
import { MEMORY } from './memory';
import { MON_PRENOM } from './mon-prenom';
import { Image, PAREIL } from './pareil';
import { PETITS_NOMBRES } from './petits-nombres';
import { TAILLES } from './tailles';
import { TRAITS } from './traits';

const TIRAGES = 200;

const pourChaqueQuestion = <Q, R, N extends Niveau, M extends Mode>(
  exercice: Exercice<Q, R, N, M>,
  verifier: (question: Q, niveau: N, mode: M) => void,
  prenom?: string,
) => {
  for (const mode of exercice.modes) {
    for (const niveau of exercice.niveaux) {
      const suivante = exercice.creerGenerateur({ niveau, mode, prenom }, Math.random);
      for (let i = 0; i < TIRAGES; i++) verifier(suivante(), niveau, mode);
    }
  }
};

describe('Jeux de petite et moyenne section', () => {
  it("les couleurs : une seule bonne carte, de la couleur de l'objet", () => {
    pourChaqueQuestion(LES_COULEURS, (q, { nbCartes }) => {
      expect(new Set(q.cartes.map((c) => c.couleur)).size).toBe(nbCartes);
      expect(q.cartes.filter((c) => LES_COULEURS.corriger(q, c).juste)).toEqual([q.bonne]);
      if (q.objet) expect(q.objet.couleur).toBe(q.bonne.nom);
    });
  });

  it('les formes : toutes différentes, sans piège entre le carré et le rectangle', () => {
    pourChaqueQuestion(LES_FORMES, (q, { nbCartes, colorees }) => {
      const noms = q.cartes.map((c) => c.nom);
      expect(new Set(noms).size).toBe(nbCartes);
      expect(noms).not.toContain(AMBIGUES[q.bonne.nom]);
      expect(q.cartes.filter((c) => LES_FORMES.corriger(q, c).juste)).toEqual([q.bonne]);
      // La couleur ne doit pas donner la réponse
      expect(new Set(q.cartes.map((c) => c.couleur)).size).toBe(colorees ? nbCartes : 1);
      if (colorees && q.modele) expect(q.modele).not.toHaveProperty('couleur', q.bonne.couleur);
    });
  });

  it('les nombres : une carte par nombre, avec le bon nombre d’objets', () => {
    pourChaqueQuestion(PETITS_NOMBRES, (q, { max }) => {
      expect(q.cartes.map((c) => c.nombre).sort()).toEqual([1, 2, 3, 4, 5].slice(0, max));
      for (const { nombre, cases } of q.cartes) expect(new Set(cases).size).toBe(nombre);
      expect(q.cartes.filter((c) => PETITS_NOMBRES.corriger(q, c).juste)).toEqual([q.bonne]);
    });
  });

  it('les traits : ils tiennent dans leur case, et leur écart se voit', () => {
    pourChaqueQuestion(TRAITS, (q, { nbTraits, ecartMin }, { type }) => {
      const tries = q.cartes.map((t) => t.longueur).sort((a, b) => a - b);
      expect(tries).toHaveLength(nbTraits);
      tries.slice(1).forEach((l, i) => expect(l - tries[i]).toBeGreaterThanOrEqual(ecartMin));
      expect(tries[0]).toBeGreaterThan(20);
      expect(q.cartes.every((t) => t.sol >= 0 && t.sol + t.longueur <= 100)).toBe(true);
      expect(q.bonne.longueur).toBe(type === 'grand' ? tries.at(-1) : tries[0]);
      expect(q.cartes.filter((t) => TRAITS.corriger(q, t).juste)).toEqual([q.bonne]);
    });
  });

  it.each(['Léo', 'ZOÉ', 'Marie-Charlotte', 'Xena', 'Ülkü'])(
    'le prénom %s : une seule étiquette est la sienne, et jamais un homonyme',
    (prenom) => {
      pourChaqueQuestion(
        MON_PRENOM,
        (q, { nbCartes, ressemblants }) => {
          const noms = q.cartes.map((c) => slug(c.texte));
          expect(new Set(noms).size).toBe(nbCartes);
          expect(slug(q.bonne.texte)).toBe(slug(prenom));
          expect(q.cartes.filter((c) => MON_PRENOM.corriger(q, c).juste)).toEqual([q.bonne]);
          const initiales = new Set(noms.map((n) => n[0]));
          if (!ressemblants) expect(initiales.size).toBe(nbCartes);
        },
        prenom,
      );
    },
  );

  it("le prénom : au niveau difficile, les autres ont la même initiale s'il y en a assez", () => {
    const mode = MON_PRENOM.modes[0];
    const niveau = MON_PRENOM.niveaux[2];
    const tirer = MON_PRENOM.creerGenerateur({ niveau, mode, prenom: 'Léo' }, Math.random);
    expect(tirer().cartes.every((c) => c.texte.startsWith('L'))).toBe(true);
  });

  it('pareil, pas pareil : une seule bonne réponse, même avec les monstres', () => {
    const ecrire = (image: Image) => JSON.stringify(image);
    pourChaqueQuestion(PAREIL, (q, { nbCartes }) => {
      const images = q.cartes.map((c) => ecrire(c.image));
      const identiques = images.filter((i) => i === ecrire(q.bonne.image));
      expect(images).toHaveLength(nbCartes);
      expect(identiques).toHaveLength(1);
      if (q.modele) expect(ecrire(q.modele)).toBe(identiques[0]);
      else expect(new Set(images).size).toBe(2);
    });
  });

  it('petit, moyen, grand : on les touche du plus petit au plus grand', () => {
    pourChaqueQuestion(TAILLES, (q, { tailles }, { type }) => {
      const { attendus, animaux } = q;
      expect(TAILLES.corriger(q, attendus).juste).toBe(true);
      if (type === 'montrer') {
        expect(animaux).toHaveLength(3);
        return;
      }
      expect(attendus.map((a) => a.taille)).toEqual(tailles);
      expect(TAILLES.corriger(q, attendus.slice(0, 1)).juste).toBe(false);
      expect(TAILLES.corriger(q, [...attendus].reverse()).juste).toBe(false);
    });
  });

  it('le memory : chaque image exactement deux fois', () => {
    pourChaqueQuestion(MEMORY, ({ paires }, { nbPaires }) => {
      const images = paires.map((c) => c.mot.emoji);
      expect(images).toHaveLength(nbPaires * 2);
      expect(new Set(images).size).toBe(nbPaires);
      expect(new Set(paires).size).toBe(nbPaires * 2);
    });
  });

  it('le chat : une position différente sur chaque image', () => {
    pourChaqueQuestion(OU_EST_LE_CHAT, (q, { nbCartes }) => {
      expect(new Set(q.cartes.map((c) => c.position)).size).toBe(nbCartes);
      expect(q.cartes.filter((c) => OU_EST_LE_CHAT.corriger(q, c).juste)).toEqual([q.bonne]);
    });
  });

  it('les cris : le bon nombre d’animaux, et jamais le coq avec la poule', () => {
    pourChaqueQuestion(CRIS_ANIMAUX, (q, { nbCartes }) => {
      const noms = q.cartes.map((c) => c.animal.nom);
      expect(new Set(noms).size).toBe(nbCartes);
      expect(noms.some((nom) => noms.includes(SOSIES[nom]))).toBe(false);
    });
  });
});
