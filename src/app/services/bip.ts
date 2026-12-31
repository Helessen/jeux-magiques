import { Injectable } from '@angular/core';

/** Petits sons fabriqués par le navigateur (Web Audio), sans fichier. */
@Injectable({ providedIn: 'root' })
export class Bip {
  private contexte: AudioContext | null = null;

  jouer(frequence: number): void {
    if (!('AudioContext' in globalThis)) return;
    this.contexte ??= new AudioContext();
    const debut = this.contexte.currentTime;
    const oscillateur = this.contexte.createOscillator();
    const volume = this.contexte.createGain();
    oscillateur.type = 'triangle';
    oscillateur.frequency.value = frequence;
    volume.gain.setValueAtTime(0.25, debut);
    volume.gain.exponentialRampToValueAtTime(0.001, debut + 0.2);
    oscillateur.connect(volume).connect(this.contexte.destination);
    oscillateur.start(debut);
    oscillateur.stop(debut + 0.2);
  }
}
