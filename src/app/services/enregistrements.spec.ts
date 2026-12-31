import 'fake-indexeddb/auto';
import { Enregistrements } from './enregistrements';

it("retrouve la voix après un redémarrage, jusqu'à ce qu'on l'efface", async () => {
  await new Enregistrements().enregistrer('bravo-1', new Uint8Array([1, 2]).buffer);

  const enregistrements = new Enregistrements();
  expect(await enregistrements.lireCles()).toEqual(['bravo-1']);
  expect([...new Uint8Array((await enregistrements.lire('bravo-1'))!)]).toEqual([1, 2]);

  await enregistrements.effacer('bravo-1');
  expect(await enregistrements.lire('bravo-1')).toBeUndefined();
});
