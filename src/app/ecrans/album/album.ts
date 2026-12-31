import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { nomDuJeu } from '../../catalogue';
import { Profils } from '../../services/profils';
import { Suivi } from '../../services/suivi';
import { Case, composerAlbum, PAGES } from '../../suivi/album';
import { Seance } from '../../suivi/seance';

const DATE = new Intl.DateTimeFormat('fr', { day: 'numeric', month: 'long' });

/** L'album d'autocollants de l'enfant, une page à la fois. */
@Component({
  selector: 'app-album',
  imports: [RouterLink],
  templateUrl: './album.html',
  styleUrl: './album.css',
})
export class EcranAlbum {
  private readonly profil = inject(Profils).actif()!;
  private readonly seances = signal<readonly Seance[]>([]);
  protected readonly album = computed(() => composerAlbum(this.seances()));
  protected readonly page = linkedSignal(() => this.album().pageCourante);
  protected readonly cases = computed(() => this.album().pages[this.page()]);
  protected readonly choisie = linkedSignal<Case[], Case | null>({
    source: this.cases,
    computation: () => null,
  });
  protected readonly prenom = this.profil.prenom;
  protected readonly pages = PAGES;

  constructor() {
    inject(Suivi)
      .lireSeances(this.profil.id)
      .then((seances) => this.seances.set(seances))
      .catch((erreur) => console.error('Album illisible', erreur));
  }

  /** « Les lettres, le 26 décembre ». */
  protected souvenir({ parties }: Case): string {
    const { exercice, debut } = parties.at(-1)!;
    return `${nomDuJeu(exercice)}, le ${DATE.format(debut)}`;
  }
}
