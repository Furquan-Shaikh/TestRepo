import { inject, Inject } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router, CanActivateFn } from '@angular/router';
import * as jwt_decode from 'jwt-decode';
import { TokenService } from '../services/tokenservice/token.service';
import { AuthService } from '../services/authservice/auth.service';;
import { switchMap, catchError } from 'rxjs/operators';
import { Observable, of } from 'rxjs';

export const authGuard: CanActivateFn = (
  route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot
): Observable<boolean> | boolean => {

  const tokenService = inject(TokenService);
  const router = inject(Router);
  const authService = inject(AuthService);

  const token = tokenService.getAccessToken();

  if (!token) {
    console.log('No token found');
    router.navigate(['/login-main']);
    return false;
  }

  try {
    const decoded: any = jwt_decode.jwtDecode(token);

    if (decoded.exp * 1000 < Date.now()) {
      console.warn('Token expired, attempting refresh...');

      return authService.refreshAccessToken().pipe(
        // switchMap(() => {
        //   return [true];
        // }),
        // catchError(() => {
        //   tokenService.clearTokens();
        //   router.navigate(['/login-main']);
        //   return [false];
        // })

        switchMap(() => of(true)),
        catchError(() => {
                          tokenService.clearTokens();
                          router.navigate(['/login-main']);
                          return of(false); 
                        })
      );
    }

    return true;

  } catch (error) {
    console.error('Invalid token');
    tokenService.clearTokens();
    router.navigate(['/login-main']);
    return false;
  }
};
