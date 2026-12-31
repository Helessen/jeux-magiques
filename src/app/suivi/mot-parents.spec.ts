import { jsPDF } from 'jspdf';
import { ChampsMot, ecrireMot, redigerMot } from './mot-parents';

const VIDE: ChampsMot = {
  ecole: '',
  enseignant: '',
  responsable: '',
  baseLegale: '',
  contact: '',
  delegue: '',
  effacement: '',
};
const lire = (champs: ChampsMot, enLigne = false) =>
  redigerMot(champs, enLigne)
    .parties.map((p) => p.texte)
    .join(' ');

describe('Mot aux parents', () => {
  it('contient ce que le RGPD demande de dire', () => {
    const texte = lire({
      ...VIDE,
      responsable: 'le DASEN',
      baseLegale: "mission d'intérêt public",
      contact: '01 02 03 04 05',
      delegue: 'dpd@exemple.fr',
      effacement: '2027-08-31',
    });
    for (const attendu of [
      'Responsable des données : le DASEN',
      "Base légale : mission d'intérêt public",
      '31 août 2027',
      'Contact : 01 02 03 04 05',
      'dpd@exemple.fr',
      'CNIL',
    ]) {
      expect(texte).toContain(attendu);
    }
    expect(texte).not.toContain('....');
  });

  it("ne parle d'une voix en ligne que s'il y en a une", () => {
    expect(lire(VIDE)).not.toContain('service en ligne');
    expect(lire(VIDE, true)).toContain('service en ligne');
  });

  it('tient sur une page, même avec des cases longues, et laisse les vides à remplir', () => {
    for (const valeur of ['', 'Une réponse assez longue '.repeat(4)]) {
      const champs = { ...VIDE };
      for (const cle of Object.keys(VIDE) as (keyof ChampsMot)[]) {
        if (cle !== 'effacement') champs[cle] = valeur;
      }
      const pdf = new jsPDF();
      ecrireMot(pdf, redigerMot(champs, true));
      expect(pdf.getNumberOfPages()).toBe(1);
    }
    expect(redigerMot(VIDE, false).ecole).toMatch(/^\.+$/);
  });
});
