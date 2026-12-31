import { Component, computed, inject, signal } from '@angular/core';
import { creerId } from '../../services/profils';
import { depuisJour, ecrireDate, ecrireJour } from '../../suivi/dates';
import { Note } from '../../suivi/note';
import { SaisieNote } from './saisie-note';
import { SuiviAffiche } from './suivi-affiche';

/** Les observations de l'adulte sur l'enfant affiché, datées, à modifier ou à supprimer. */
@Component({
  selector: 'app-onglet-notes',
  imports: [SaisieNote],
  templateUrl: './onglet-notes.html',
  styleUrls: ['./onglet.css', './onglet-notes.css'],
})
export class OngletNotes {
  private readonly affiche = inject(SuiviAffiche);

  protected readonly prenom = computed(() => this.affiche.enfant()?.prenom);
  /** Sur l'écran, la plus récente en premier. Le PDF les met dans l'ordre chronologique. */
  protected readonly notes = computed(() =>
    [...this.affiche.notes()].reverse().map((note) => ({
      note,
      jour: ecrireJour(depuisJour(note.date)),
      modifiee: note.modifiee && ecrireDate(new Date(note.modifiee)),
    })),
  );
  /** Le texte en cours, gardé si l'adulte va voir un autre onglet ou un autre enfant. */
  protected readonly brouillon = this.affiche.brouillon;

  protected readonly edition = signal<string | null>(null);
  protected readonly texteEdition = signal('');
  protected readonly aSupprimer = signal<string | null>(null);

  protected async ajouter(saisie: Pick<Note, 'date' | 'texte'>): Promise<void> {
    const profil = this.affiche.enfant()!.id;
    const note = { id: creerId(), profil, ...saisie, creee: Date.now() };
    if (await this.affiche.garderNote(note)) this.affiche.ecrireBrouillon(profil, '');
  }

  protected modifier(note: Note): void {
    this.edition.set(note.id);
    this.texteEdition.set(note.texte);
    this.aSupprimer.set(null);
  }

  protected async enregistrer(note: Note, saisie: Pick<Note, 'date' | 'texte'>): Promise<void> {
    if (await this.affiche.garderNote({ ...note, ...saisie, modifiee: Date.now() })) {
      this.edition.set(null);
    }
  }

  protected ecrire(texte: string): void {
    this.affiche.ecrireBrouillon(this.affiche.enfant()!.id, texte);
  }

  protected async supprimer(note: Note): Promise<void> {
    await this.affiche.supprimerNote(note.id);
    this.aSupprimer.set(null);
  }
}
