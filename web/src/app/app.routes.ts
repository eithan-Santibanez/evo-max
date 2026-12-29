import { Routes } from '@angular/router';
import { authGuard, guestGuard, roleGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./features/auth/reset-password.component').then(
        (m) => m.ResetPasswordComponent
      ),
  },
  {
    path: 'pending',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/auth/pending.component').then((m) => m.PendingApprovalComponent),
  },
  {
    path: 'trainer',
    canActivate: [roleGuard('trainer')],
    loadComponent: () =>
      import('./features/trainer/trainer-layout.component').then(
        (m) => m.TrainerLayoutComponent
      ),
    children: [
      {
        path: 'students',
        loadComponent: () =>
          import('./features/trainer/trainer-students.component').then(
            (m) => m.TrainerStudentsComponent
          ),
      },
      {
        path: 'exercises',
        loadComponent: () =>
          import('./features/trainer/trainer-exercises.component').then(
            (m) => m.TrainerExercisesComponent
          ),
      },
      {
        path: 'routines',
        loadComponent: () =>
          import('./features/trainer/trainer-routines.component').then(
            (m) => m.TrainerRoutinesComponent
          ),
      },
      {
        path: 'messages',
        loadComponent: () =>
          import('./features/trainer/trainer-messages.component').then(
            (m) => m.TrainerMessagesComponent
          ),
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/settings/settings.component').then((m) => m.SettingsComponent),
      },
      { path: '', redirectTo: 'students', pathMatch: 'full' },
    ],
  },
  {
    path: 'student',
    canActivate: [roleGuard('student')],
    loadComponent: () =>
      import('./features/student/student-layout.component').then(
        (m) => m.StudentLayoutComponent
      ),
    children: [
      {
        path: 'routine',
        loadComponent: () =>
          import('./features/student/student-routine.component').then(
            (m) => m.StudentRoutineComponent
          ),
      },
      {
        path: 'progress',
        loadComponent: () =>
          import('./features/student/student-progress.component').then(
            (m) => m.StudentProgressComponent
          ),
      },
      {
        path: 'chat',
        loadComponent: () =>
          import('./features/student/student-chat.component').then(
            (m) => m.StudentChatComponent
          ),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/student/student-profile.component').then(
            (m) => m.StudentProfileComponent
          ),
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/settings/settings.component').then((m) => m.SettingsComponent),
      },
      { path: '', redirectTo: 'routine', pathMatch: 'full' },
    ],
  },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' },
];
