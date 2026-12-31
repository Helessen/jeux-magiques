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
