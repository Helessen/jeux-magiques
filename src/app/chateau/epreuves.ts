import { Type } from '@angular/core';
import { EpreuveArchers } from './epreuve-archers';
import { EpreuveChef } from './epreuve-chef';
import { EpreuveCour } from './epreuve-cour';
import { EpreuveHerse } from './epreuve-herse';
import { EpreuveMarches } from './epreuve-marches';
import { EpreuvePassages } from './epreuve-passages';
import { EpreuvePorte } from './epreuve-porte';
import { EpreuvePrenom } from './epreuve-prenom';
import { EpreuvePrincesse } from './epreuve-princesse';
import { IdEpreuve } from './histoire';

/** L'écran de chaque étape. L'ordre et les titres sont dans histoire.ts. */
export const EPREUVES: Readonly<Record<IdEpreuve, Type<unknown>>> = {
  prenom: EpreuvePrenom,
  archers: EpreuveArchers,
  herse: EpreuveHerse,
  cour: EpreuveCour,
  porte: EpreuvePorte,
  marches: EpreuveMarches,
  passages: EpreuvePassages,
  chef: EpreuveChef,
  princesse: EpreuvePrincesse,
};
