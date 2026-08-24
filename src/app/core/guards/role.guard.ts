import { inject } from '@angular/core';
import {
  CanActivateFn,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  Router,
} from '@angular/router';
import * as jwt_decode from 'jwt-decode';
import { TokenService } from '../services/tokenservice/token.service';
import { AuthService } from '../services/authservice/auth.service';
import { switchMap, catchError } from 'rxjs/operators';
import { Observable, of } from 'rxjs';
import { Injectable } from '@angular/core';
import { CanActivate } from '@angular/router';
import { Role } from 'src/app/role/role.enum';

// ============================================================
// ✅ AUTH GUARD — checks if user has a valid/non-expired token
// ============================================================
export const authGuard: CanActivateFn = (
  route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot
): Observable<boolean> | boolean => {
  const tokenService = inject(TokenService);
  const router = inject(Router);
  const authService = inject(AuthService);

  const token = tokenService.getAccessToken();
  if (!token) {
    console.log('authGuard: No token found, redirecting to login-main');
    router.navigate(['/login-main']);
    return false;
  }

  try {
    const decoded: any = jwt_decode.jwtDecode(token);

    if (decoded.exp * 1000 < Date.now()) {
      console.warn('authGuard: Token expired, attempting refresh...');
      return authService.refreshAccessToken().pipe(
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
    console.error('authGuard: Invalid token');
    tokenService.clearTokens();
    router.navigate(['/login-main']);
    return false;
  }
};

// ============================================================
// ✅ ROLE GUARD — checks if user has the required role
// Supports: ROLE_USER, ROLE_ADMIN, ROLE_MGR, ROLE_ORG, ROLE_INSTRUCTOR
// Works for regular users, clients, and HR users
// ============================================================
@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  constructor(private router: Router, private tokenService: TokenService) {}

  canActivate(
    next: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean {
    const requiredRoles: string[] = next.data['roles'] || [];

    // ✅ Step 1: Try to get role from localStorage first
    let userRole: string | null = localStorage.getItem('role');

    // ✅ Step 2: If not in localStorage, decode from token
    if (!userRole) {
      const token = this.tokenService.getAccessToken();
      if (token) {
        try {
          const decoded: any = jwt_decode.jwtDecode(token);

          // ✅ Fixed: check all possible role fields from backend JWT
          // Backend sets roles as array: decoded.roles = ['ROLE_USER']
          // Some services set: decoded.role = 'ROLE_USER'
          userRole =
            decoded.roles?.[0] ||        // ✅ Array format (main backend)
            decoded.role ||               // ✅ Single string format
            decoded.authorities?.[0]?.authority || // ✅ Spring Security format
            null;

          if (userRole) {
            localStorage.setItem('role', userRole);
            console.log('RoleGuard: Role saved from token:', userRole);
          }
        } catch (error) {
          console.error('RoleGuard: Failed to decode token', error);
        }
      }
    }

    console.log('RoleGuard: Required roles:', requiredRoles);
    console.log('RoleGuard: User role:', userRole);

    if (!userRole) {
      console.error('RoleGuard: No role found, redirecting to login-main');
      this.router.navigate(['/login-main']);
      return false;
    }

    if (!requiredRoles.includes(userRole)) {
      console.error(
        'RoleGuard: Access denied. User role:',
        userRole,
        'Required:',
        requiredRoles
      );
      this.router.navigate(['/login-main']);
      return false;
    }

    console.log('RoleGuard: Access granted for role:', userRole);
    return true;
  }
}

// ============================================================
// ✅ EMPLOYEE HR GUARD — only allows ROLE_USER (employees)
// ============================================================
@Injectable({ providedIn: 'root' })
export class EmployeeHrGuard implements CanActivate {
  constructor(private router: Router, private tokenService: TokenService) {}

  canActivate(
    next: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean {
    const isAuthenticated = this.tokenService.hasValidToken();
    const isEmployee = this.tokenService.isEmployee();

    if (!isAuthenticated || !isEmployee) {
      this.router.navigate(['/login-main']);
      return false;
    }
    return true;
  }
}