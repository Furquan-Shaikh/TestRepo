import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandlerFn,
  HttpInterceptorFn,
  HttpRequest,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { catchError, filter, switchMap, take } from 'rxjs/operators';
import { AuthService } from '../services/authservice/auth.service';
import { TokenService } from '../services/tokenservice/token.service';

let isRefreshing = false;
const refreshTokenSubject = new BehaviorSubject<string | null>(null);

const publicAuthRoutes = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/api/hr/signup',
  '/api/hr/login',
  '/api/client/register',
  '/api/client/login',
];

export const jwtInterceptor: HttpInterceptorFn = (
  req: HttpRequest<any>,
  next: HttpHandlerFn
): Observable<HttpEvent<any>> => {
  const authService = inject(AuthService);
  const tokenService = inject(TokenService);

  const accessToken = tokenService.getAccessToken();

  const isPublicAuthRequest = publicAuthRoutes.some((route) =>
    req.url.includes(route)
  );

  if (accessToken && !isPublicAuthRequest) {
    req = req.clone({
      setHeaders: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
  }

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && authService.hasRefreshToken()) {
        if (!isRefreshing) {
          isRefreshing = true;
          refreshTokenSubject.next(null);

          return authService.refreshAccessToken().pipe(
            switchMap((response: any) => {
              isRefreshing = false;

              const newToken = response?.accessToken;

              if (!newToken) {
                authService.logout();
                return throwError(
                  () => new Error('Session expired. Please log in again.')
                );
              }

              tokenService.storeTokens(
                newToken,
                tokenService.getRefreshToken() || ''
              );

              refreshTokenSubject.next(newToken);

              const clonedRequest = req.clone({
                setHeaders: {
                  Authorization: `Bearer ${newToken}`,
                },
              });

              return next(clonedRequest);
            }),
            catchError(() => {
              isRefreshing = false;
              authService.logout();

              return throwError(
                () => new Error('Session expired. Please log in again.')
              );
            })
          );
        }

        return refreshTokenSubject.pipe(
          filter((token) => token != null),
          take(1),
          switchMap((token) => {
            const clonedRequest = req.clone({
              setHeaders: {
                Authorization: `Bearer ${token}`,
              },
            });

            return next(clonedRequest);
          })
        );
      }

      return throwError(() => error);
    })
  );
};