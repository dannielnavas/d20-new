import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./features/dm-auth/dm-login.component').then((m) => m.DmLoginComponent),
  },
  {
    path: 'sessions',
    loadComponent: () =>
      import('./features/dm-auth/sessions-list.component').then((m) => m.SessionsListComponent),
  },
  {
    path: 'dm/setup/:roomId',
    loadComponent: () =>
      import('./features/dm-setup/dm-setup.component').then((m) => m.DmSetupComponent),
  },
  {
    path: 'join/:roomId',
    loadComponent: () =>
      import('./features/player-onboarding/join-room.component').then((m) => m.JoinRoomComponent),
  },
  {
    path: 'join/:roomId/character-select',
    loadComponent: () =>
      import('./features/player-onboarding/character-select.component').then(
        (m) => m.CharacterSelectComponent,
      ),
  },
  {
    path: 'table/:roomId',
    loadComponent: () =>
      import('./features/game-table/game-table.component').then((m) => m.GameTableComponent),
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'table/06967b',
  },
  {
    path: '**',
    redirectTo: 'table/06967b',
  },
];
