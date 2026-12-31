import { Component, computed, inject, signal } from '@angular/core';
import { insecables } from '../../moteur/texte';
import { Voix } from '../../services/voix';
import { ChampsMot, redigerMot } from '../../suivi/mot-parents';
import { SuiviAffiche } from './suivi-affiche';

type Champ = Exclude<keyof ChampsMot, 'effacement'>;

/** Ce que l'application garde, ce qu'une école doit faire avant, et le mot aux parents. */
@Component({
  selector: 'app-onglet-donnees',
  styleUrls: ['./onglet.css', './onglet-donnees.css'],
  templateUrl: './onglet-donnees.html',
})
export class OngletDonnees {
  private readonly affiche = inject(SuiviAffiche);
  /** D'où vient la voix qui lit les phrases, sur cet appareil. */
  protected readonly voix = inject(Voix).origineSynthese;

  protected readonly cases: { id: Champ; nom: string; exemple: string }[] = [
    { id: 'ecole', nom: "Nom et ville de l'école", exemple: '' },
    { id: 'enseignant', nom: "Nom de l'enseignant", exemple: '' },
    {
      id: 'responsable',
      nom: 'Responsable des données',
      exemple: 'École publique : le DASEN, avec son adresse',
    },
    { id: 'baseLegale', nom: 'Base légale', exemple: 'À demander au délégué' },
    { id: 'contact', nom: 'Contact pour les parents', exemple: "Le téléphone de l'école" },
    { id: 'delegue', nom: 'Délégué à la protection des données', exemple: "Celui de l'académie" },
  ];
  /** Gardés seulement le temps de la visite : rien n'est enregistré. */
  protected readonly champs = signal<ChampsMot>({
    ecole: '',
    enseignant: '',
    responsable: '',
    baseLegale: '',
    contact: '',
    delegue: '',
    effacement: this.affiche.groupe()?.expiration ?? '',
  });
  protected readonly mot = computed(() => redigerMot(this.champs(), this.voix() === 'en-ligne'));
  protected readonly insecables = insecables;
  protected readonly sources = [
    {
      nom: "CNIL, outils numériques à l'école",
      adresse:
        'https://www.cnil.fr/fr/enseignement-premier-second-degres-bonnes-pratiques-outils-collaboratifs',
    },
    {
      nom: 'CNIL, informer les personnes',
      adresse: 'https://www.cnil.fr/fr/conformite-rgpd-information-des-personnes-et-transparence',
    },
    {
      nom: 'Éduscol, délégués à la protection des données',
      adresse: 'https://eduscol.education.gouv.fr/4935/delegues-la-protection-des-donnees-dpd',
    },
    {
      nom: 'académie de Toulouse, registre des écoles',
      adresse: 'https://pedagogie.ac-toulouse.fr/prim65/rgpd',
    },
    {
      nom: 'RGPD, article 2',
      adresse: 'https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre1',
    },
  ];
  protected readonly enCours = signal(false);

  protected completer(champ: keyof ChampsMot, valeur: string): void {
    this.champs.update((champs) => ({ ...champs, [champ]: valeur }));
  }

  protected async telecharger(): Promise<void> {
    this.enCours.set(true);
    try {
      const [{ jsPDF }, { ecrireMot }] = await Promise.all([
        import('jspdf'),
        import('../../suivi/mot-parents'),
      ]);
      const pdf = new jsPDF();
      ecrireMot(pdf, this.mot());
      pdf.save('mot-aux-parents.pdf');
    } catch (erreur) {
      this.affiche.signaler("Le mot n'a pas pu être créé.", erreur);
    } finally {
      this.enCours.set(false);
    }
  }
}
