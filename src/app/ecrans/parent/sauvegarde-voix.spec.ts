import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Enregistrements } from '../../services/enregistrements';
import { encoderWav } from '../../services/son';
import { Voix } from '../../services/voix';
import { fermerCoffre, ouvrirCoffre } from '../../suivi/coffre';
import { ecrireVoix, lireVoix } from '../../suivi/sauvegarde-voix';
import { SauvegardeVoix } from './sauvegarde-voix';

const son = (volume: number) => encoderWav(new Float32Array([0, volume, -volume]), 24_000);
const octets = (tampon: ArrayBuffer | undefined) => [...new Uint8Array(tampon!)];

describe('Sauvegarde de la voix', () => {
  let ecran: ComponentFixture<SauvegardeVoix>;
  let page: HTMLElement;
  let enregistrements: Enregistrements;
  const chercherEnregistrements = vi.fn(async () => new Map());

  const bouton = (texte: string) =>
    [...page.querySelectorAll('button')].find((b) => b.textContent.includes(texte))!;
  const cliquer = async (texte: string) => {
    bouton(texte).click();
    ecran.detectChanges();
  };
  const attendre = (texte: string) =>
    vi.waitFor(() => {
      ecran.detectChanges();
      expect(page.textContent).toContain(texte);
    });
  const choisir = async (contenu: string) => {
    await cliquer('Remettre ma voix');
    const champ = page.querySelector<HTMLInputElement>('input[type=file]')!;
    Object.defineProperty(champ, 'files', { value: [new File([contenu], 'voix.json')] });
    champ.dispatchEvent(new Event('change'));
  };

  beforeEach(async () => {
    chercherEnregistrements.mockClear();
    TestBed.configureTestingModule({
      providers: [{ provide: Voix, useValue: { chercherEnregistrements } }],
    });
    enregistrements = TestBed.inject(Enregistrements);
    for (const cle of await enregistrements.lireCles()) await enregistrements.effacer(cle);
    ecran = TestBed.createComponent(SauvegardeVoix);
    page = ecran.nativeElement;
    ecran.detectChanges();
  });

  afterEach(() => vi.restoreAllMocks());

  it('emporte toutes les phrases dans un fichier, puis les remet à l’identique', async () => {
    await cliquer('Sauvegarder ma voix');
    await attendre('aucune phrase enregistrée');

    await enregistrements.enregistrer('bravo-1', son(0.5));
    await enregistrements.enregistrer('bravo-2', son(0.2));
    let fichier: Blob | undefined;
    URL.createObjectURL = (blob: Blob) => ((fichier = blob), 'blob:voix');
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    await cliquer('Sauvegarder ma voix');
    await attendre('avec 2 phrases');
    // Sauvegarder ne touche pas aux enregistrements
    expect(await enregistrements.lireCles()).toEqual(['bravo-1', 'bravo-2']);

    await enregistrements.effacer('bravo-1');
    await enregistrements.effacer('bravo-2');
    await choisir(await fichier!.text());
    await attendre('À ajouter ici : 2');
    await cliquer('Remettre');
    await attendre("C'est fait : 2 phrases");
    expect(octets(await enregistrements.lire('bravo-1'))).toEqual(octets(son(0.5)));
    expect(octets(await enregistrements.lire('bravo-2'))).toEqual(octets(son(0.2)));
    expect(chercherEnregistrements).toHaveBeenCalledWith(['bravo-1', 'bravo-2']);
  });

  it('garde une phrase déjà enregistrée ici, sauf si la case est cochée', async () => {
    await enregistrements.enregistrer('bravo-1', son(0.5));
    await enregistrements.enregistrer('non', son(0.4));
    const sons = new Map([
      ['bravo-1', son(0.9)],
      ['bravo-2', son(0.2)],
    ]);
    const contenu = ecrireVoix({ date: Date.now(), sons });

    await choisir(contenu);
    await attendre('À ajouter ici : 1');
    await cliquer('Remettre');
    await attendre("C'est fait : 1 phrase");
    expect(octets(await enregistrements.lire('bravo-1'))).toEqual(octets(son(0.5)));

    await choisir(contenu);
    await attendre('enregistrées autrement ici (1)');
    expect(bouton('Remettre').disabled).toBe(true);
    page.querySelector<HTMLInputElement>('input[type=checkbox]')!.click();
    ecran.detectChanges();
    await cliquer('Remettre');
    await attendre("C'est fait : 1 phrase");
    expect(octets(await enregistrements.lire('bravo-1'))).toEqual(octets(son(0.9)));
    expect(await enregistrements.lireCles()).toEqual(['bravo-1', 'bravo-2', 'non']);

    await choisir(contenu);
    await attendre('Tout est déjà sur cet appareil');
  });

  it('refuse un autre fichier sans toucher aux enregistrements', async () => {
    await enregistrements.enregistrer('bravo-1', son(0.5));
    await choisir('une liste de courses');
    await attendre("n'est pas une sauvegarde de ta voix");
    expect(octets(await enregistrements.lire('bravo-1'))).toEqual(octets(son(0.5)));
  });
});

it('explique ce qui ne va pas dans un fichier', async () => {
  const bon = ecrireVoix({ date: 1, sons: new Map([['non', son(0.5)]]) });
  expect(lireVoix(bon).sons.size).toBe(1);
  expect(() => lireVoix(bon.slice(0, -20))).toThrow('abîmé');
  const pasUnSon = new TextEncoder().encode('bonjour tout le monde').buffer;
  expect(() => lireVoix(ecrireVoix({ date: 1, sons: new Map([['non', pasUnSon]]) }))).toThrow(
    'abîmé',
  );
  expect(() => lireVoix(bon.replace('"version":1', '"version":2'))).toThrow('plus récente');
  // Les deux fichiers de l'application se ressemblent : chacun renvoie vers le bon onglet
  expect(() => lireVoix('{"format":"jeux-magiques"}')).toThrow('« Enfants »');
  await expect(ouvrirCoffre(bon, 'x')).rejects.toThrow('« Ta voix »');
  expect(await fermerCoffre('x', 'x')).toContain('"format":"jeux-magiques"');
});
