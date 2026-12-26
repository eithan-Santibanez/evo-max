import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { UserRole } from '../models/profile.model';

export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  await auth.whenReady();
  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }
  return true;
};

export const guestGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  await auth.whenReady();
  if (!auth.isAuthenticated()) {
    return true;
  }

  const prof = auth.profile();
  if (!prof || prof.status !== 'active') {
    return router.createUrlTree(['/pending']);
  }
  return router.createUrlTree([prof.role === 'trainer' ? '/trainer' : '/student']);
};

export function roleGuard(expectedRole: UserRole): CanActivateFn {
  return async () => {
    const auth = inject(AuthService);
    const router = inject(Router);

    await auth.whenReady();
    if (!auth.isAuthenticated()) {
      return router.createUrlTree(['/login']);
    }

    const prof = auth.profile();
    if (!prof) {
      return router.createUrlTree(['/login']);
    }

    if (prof.status !== 'active') {
      return router.createUrlTree(['/pending']);
    }

    if (prof.role !== expectedRole) {
      return router.createUrlTree([prof.role === 'trainer' ? '/trainer' : '/student']);
    }

    return true;
  };
}
