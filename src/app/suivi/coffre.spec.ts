import { fermerCoffre, ouvrirCoffre } from './coffre';

describe('Coffre', () => {
  const texte = JSON.stringify({ prenom: 'Zoé', emoji: '🐿️' });
  const motDePasse = 'été lune vélo pain';

  it("s'ouvre avec le bon mot de passe, et ne laisse rien lire sans lui", async () => {
    const fichier = await fermerCoffre(texte, motDePasse);
    expect(fichier).not.toContain('prenom');
    expect(await ouvrirCoffre(fichier, motDePasse)).toBe(texte);
    // Le même « é », écrit autrement par un autre appareil
    expect(await ouvrirCoffre(fichier, motDePasse.normalize('NFD'))).toBe(texte);
    await expect(ouvrirCoffre(fichier, 'autre')).rejects.toThrow('mot de passe');
    expect(await fermerCoffre(texte, motDePasse)).not.toBe(fichier);
  });

  it('refuse un fichier modifié, étranger ou trop récent', async () => {
    const coffre = JSON.parse(await fermerCoffre(texte, motDePasse));
    const contenu = (coffre.contenu[0] === 'A' ? 'B' : 'A') + coffre.contenu.slice(1);
    const ouvrir = (fichier: string) => ouvrirCoffre(fichier, motDePasse);
    await expect(ouvrir(JSON.stringify({ ...coffre, contenu }))).rejects.toThrow('abîmé');
    await expect(ouvrir('%PDF-1.4')).rejects.toThrow("n'est pas une sauvegarde");
    await expect(ouvrir('null')).rejects.toThrow("n'est pas une sauvegarde");
    await expect(ouvrir(JSON.stringify({ ...coffre, version: 2 }))).rejects.toThrow('plus récente');
  });

  it('ferme un gros contenu, comme une classe pendant un an', async () => {
    const gros = 'é'.repeat(2_000_000);
    expect((await ouvrirCoffre(await fermerCoffre(gros, 'x'), 'x')) === gros).toBe(true);
  });
});
