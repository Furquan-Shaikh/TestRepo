import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { Router } from '@angular/router';
import { HrService } from 'src/app/core/services/hr/hrservice.service';
import { TokenService } from 'src/app/core/services/tokenservice/token.service';

@Component({
  selector: 'app-hrlogin',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './hrlogin.component.html',
  styleUrls: ['./hrlogin.component.scss']
})
export class HrloginComponent implements OnInit {
  loginForm!: FormGroup;
  errorMessage: string | null = null;
  isSuccess = false;
  isLoading = false;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private hrService: HrService,
    private tokenService: TokenService
  ) {}

  ngOnInit(): void {
    this.loginForm = this.fb.group({
      clientCode: ['', [Validators.required, Validators.pattern('^[0-9]{6}$')]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });

    this.loginForm.valueChanges.subscribe(() => {
      this.errorMessage = null;
    });
  }

  onLogin() {
    this.errorMessage = null;

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;

    this.hrService.login(this.loginForm.value).subscribe({
      next: (res: any) => {
        const token = this.extractToken(res);

        if (!token) {
          this.errorMessage = 'Invalid login response (token missing)';
          this.isLoading = false;
          return;
        }

        this.tokenService.setAccessToken(token);

        console.log("TOKEN AFTER LOGIN:", this.tokenService.getAccessToken());

        const refreshToken =
          res?.data?.refreshToken || res?.refreshToken || res?.data?.refresh_token;
        if (refreshToken) {
          this.tokenService.setRefreshToken(refreshToken);
        }

        const role = this.extractRole(res, token);
        if (role) {
          localStorage.setItem('role', role);
        }

        this.router.navigate(['/layout/dashboard']).then((navigated) => {
          if (!navigated) {
            this.errorMessage =
              role
                ? 'Login succeeded, but dashboard navigation was blocked.'
                : 'Login succeeded, but no allowed role was found for dashboard access.';
          }
        });

        this.isLoading = false;
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Login failed. Please try again.';
        this.isLoading = false;

        setTimeout(() => {
          this.errorMessage = null;
        }, 4000);
      }
    });
  }

  closePopup() {
    this.errorMessage = null;
  }

  private extractToken(res: any): string | null {
    return (
      res?.data?.token ||
      res?.token ||
      res?.data?.accessToken ||
      res?.accessToken ||
      null
    );
  }

  private extractRole(res: any, token: string): string | null {
    const responseRole =
      res?.data?.role ||
      res?.role ||
      res?.data?.roles?.[0] ||
      res?.roles?.[0] ||
      res?.data?.authorities?.[0]?.authority ||
      res?.authorities?.[0]?.authority;

    if (responseRole) {
      return responseRole;
    }

    const decoded = this.tokenService.decodeToken(token);
    return (
      decoded?.roles?.[0] ||
      decoded?.role ||
      decoded?.authorities?.[0]?.authority ||
      null
    );
  }
}
