import { Routes } from '@angular/router';
import { EcranAlbum } from './ecrans/album/album';
import { EcranJeu } from './ecrans/jeu/jeu';
import { Menu } from './ecrans/menu/menu';
import { EcranProfils } from './ecrans/profils/profils';
import { gardeParent } from './services/acces-parent';
import { chargerProfils, gardeChateau, gardeProfil } from './services/gardes';

export const routes: Routes = [
  { path: '', component: Menu, canActivate: [gardeProfil] },
  { path: 'jeu/:id', component: EcranJeu, canActivate: [gardeProfil] },
  { path: 'album', component: EcranAlbum, canActivate: [gardeProfil] },
  { path: 'profils', component: EcranProfils, canActivate: [chargerProfils] },
  {
    path: 'chateau',
    canActivate: [gardeProfil, gardeChateau],
    loadComponent: () => import('./chateau/ecran-chateau').then((m) => m.EcranChateau),
  },
  {
    path: 'parent/acces',
    loadComponent: () => import('./ecrans/parent/acces').then((m) => m.EcranAcces),
  },
  {
    path: 'parent',
    canActivate: [gardeParent, chargerProfils],
    loadComponent: () => import('./ecrans/parent/espace-parent').then((m) => m.EspaceParent),
  },
  { path: '**', redirectTo: '' },
];
