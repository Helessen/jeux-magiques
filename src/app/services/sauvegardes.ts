import { inject, Injectable } from '@angular/core';
import { Groupe } from '../suivi/groupe';
import { fermerCoffre, ouvrirCoffre } from '../suivi/coffre';
import { Profil } from '../suivi/profil';
import {
  Existant,
  groupeCorrespondant,
  lireSauvegarde,
  preparerImport,
  Sauvegarde,
} from '../suivi/sauvegarde';
import { creerId, Profils } from './profils';
import { Suivi } from './suivi';

/** Emporte les données d'un appareil à un autre, dans un fichier protégé par un mot de passe. */
@Injectable({ providedIn: 'root' })
export class Sauvegardes {
  private readonly suivi = inject(Suivi);
  private readonly profils = inject(Profils);

  /** Le contenu du fichier. Avec un groupe, il sera recréé à l'import ; sinon, les enfants seuls. */
  async exporter(
    enfants: readonly Profil[],
    groupe: Groupe | undefined,
    motDePasse: string,
  ): Promise<string> {
    const sauvegarde: Sauvegarde = {
      date: Date.now(),
      ...(groupe && { groupe }),
      enfants: await Promise.all(
        enfants.map(async ({ groupe: _, ...profil }) => ({
          profil,
          chateau: (await this.suivi.lireChateau(profil.id)) ?? undefined,
          planning: await this.suivi.lirePlanning(profil.id),
          seances: await this.suivi.lireSeances(profil.id),
          notes: await this.suivi.lireNotes(profil.id),
        })),
      ),
    };
    return fermerCoffre(JSON.stringify(sauvegarde), motDePasse);
  }

  async ouvrir(fichier: string, motDePasse: string): Promise<Sauvegarde> {
    return lireSauvegarde(await ouvrirCoffre(fichier, motDePasse));
  }

  /** Ajoute le contenu du fichier, et rend le groupe à afficher ensuite. */
  async importer(
    sauvegarde: Sauvegarde,
    destination: Groupe | undefined,
    reunis: ReadonlyMap<string, Profil>,
  ): Promise<Groupe | undefined> {
    const profils = await this.suivi.lireProfils();
    const plannings = await Promise.all(
      profils.map(async ({ id }) => [id, await this.suivi.lirePlanning(id)] as const),
    );
    const existant: Existant = {
      groupes: await this.suivi.lireGroupes(),
      profils,
      seances: await this.suivi.lireSeances(),
      notes: await this.suivi.lireNotes(),
      plannings: new Map(plannings),
      chateaux: await this.suivi.lireChateaux(),
    };
    const ajouts = preparerImport(sauvegarde, existant, {
      destination,
      reunis,
      maintenant: new Date(),
      creerId,
    });
    const actif = this.profils.groupeActif();
    const joueur = this.profils.joueurs()[0]?.id;
    await this.suivi.importer(ajouts);
    await this.profils.relire();

    // Le groupe qui jouait continue, même si ses enfants viennent de recevoir un nom de groupe
    const suite = actif?.id ?? this.profils.liste().find((p) => p.id === joueur)?.groupe;
    if (suite) this.profils.choisirGroupe(suite);
    return sauvegarde.groupe
      ? groupeCorrespondant(sauvegarde, this.profils.groupes())
      : destination;
  }
}
