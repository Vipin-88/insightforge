import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../../auth/auth.service';

export const authGuard: CanActivateFn = () => {
  return inject(AuthService).isSignedIn() || inject(Router).createUrlTree(['/login']);
};

export const guestGuard: CanActivateFn = () => {
  return !inject(AuthService).isSignedIn() || inject(Router).createUrlTree(['/home']);
};
