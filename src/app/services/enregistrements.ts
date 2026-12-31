import { Injectable } from '@angular/core';
import { DBSchema, IDBPDatabase, openDB } from 'idb';

interface Schema extends DBSchema {
  /** Un fichier WAV par clé de parole. */
  sons: { key: string; value: ArrayBuffer };
}

/** Garde la voix du parent sur l'appareil (IndexedDB), à part des résultats de l'enfant. */
@Injectable({ providedIn: 'root' })
export class Enregistrements {
  private base: Promise<IDBPDatabase<Schema>> | null = null;

  async lire(cle: string): Promise<ArrayBuffer | undefined> {
    return (await this.ouvrir()).get('sons', cle);
  }

  async lireCles(): Promise<string[]> {
    return (await this.ouvrir()).getAllKeys('sons');
  }

  async lireTout(): Promise<Map<string, ArrayBuffer>> {
    const sons = (await this.ouvrir()).transaction('sons').store;
    const [cles, valeurs] = await Promise.all([sons.getAllKeys(), sons.getAll()]);
    return new Map(cles.map((cle, i) => [cle, valeurs[i]]));
  }

  /**
   * Ajoute des sons, tous ou aucun. Une phrase déjà enregistrée ici est gardée, sauf si sa clé est
   * dans `aRemplacer`. Renvoie le nombre de sons écrits.
   */
  async ajouter(
    sons: ReadonlyMap<string, ArrayBuffer>,
    aRemplacer: ReadonlySet<string>,
  ): Promise<number> {
    const transaction = (await this.ouvrir()).transaction('sons', 'readwrite');
    const presents = new Set(await transaction.store.getAllKeys());
    const ecrits = [...sons].filter(([cle]) => !presents.has(cle) || aRemplacer.has(cle));
    await Promise.all([
      ...ecrits.map(([cle, son]) => transaction.store.put(son, cle)),
      transaction.done,
    ]);
    return ecrits.length;
  }

  async enregistrer(cle: string, son: ArrayBuffer): Promise<void> {
    await (await this.ouvrir()).put('sons', son, cle);
  }

  async effacer(cle: string): Promise<void> {
    await (await this.ouvrir()).delete('sons', cle);
  }

  private ouvrir(): Promise<IDBPDatabase<Schema>> {
    this.base ??= openDB<Schema>('jeux-magiques-voix', 1, {
      upgrade: (base) => void base.createObjectStore('sons'),
    });
    return this.base;
  }
}
