import { Injectable } from '@angular/core';
import { encoderWav, rogner } from './son';

/** Mesures par seconde : bien assez pour une voix, et des enregistrements légers. */
const FREQUENCE = 24_000;

/** Enregistre la voix avec le micro de l'appareil. */
@Injectable({ providedIn: 'root' })
export class Micro {
  private enregistreur: MediaRecorder | null = null;
  /** Change à chaque demande, ce qui annule celle qui attendait encore l'autorisation. */
  private jeton = 0;

  /** Le navigateur demande l'autorisation la première fois. Renvoie false si l'on a annulé. */
  async demarrer(): Promise<boolean> {
    this.annuler();
    const monJeton = this.jeton;
    const flux = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } });
    if (monJeton !== this.jeton) {
      couper(flux);
      return false;
    }
    this.enregistreur = new MediaRecorder(flux);
    this.enregistreur.start();
    return true;
  }

  /** Renvoie un fichier WAV sans les silences autour, ou null si l'on n'a rien entendu. */
  async arreter(): Promise<ArrayBuffer | null> {
    const enregistreur = this.enregistreur;
    if (!enregistreur) return null;
    this.enregistreur = null;
    const donnees = new Promise<Blob>((recu) => {
      enregistreur.ondataavailable = ({ data }) => recu(data);
    });
    enregistreur.stop();
    const compresse = await (await donnees).arrayBuffer();
    couper(enregistreur.stream);
    if (compresse.byteLength === 0) return null;
    const son = await new OfflineAudioContext(1, 1, FREQUENCE).decodeAudioData(compresse);
    const voix = rogner(son.getChannelData(0), FREQUENCE);
    return voix && encoderWav(voix, FREQUENCE);
  }

  annuler(): void {
    this.jeton++;
    if (!this.enregistreur) return;
    this.enregistreur.stop();
    couper(this.enregistreur.stream);
    this.enregistreur = null;
  }
}

/** Libère le micro : le voyant s'éteint. */
const couper = (flux: MediaStream): void => flux.getTracks().forEach((piste) => piste.stop());
