import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { Router } from '@angular/router';
import { ClientService } from 'src/app/core/services/client/clientservice.service';
import { TokenService } from 'src/app/core/services/tokenservice/token.service';

@Component({
  selector: 'app-loginclient',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './loginclient.component.html',
  styleUrls: ['./loginclient.component.scss']
})
export class LoginclientComponent implements OnInit {
  loginForm!: FormGroup;
  message: string | null = null;
  isSuccess = false;
  isLoading = false;

  constructor(
    private fb: FormBuilder,
    private clientService: ClientService,
    private router: Router,
    private tokenService: TokenService
  ) {}

  ngOnInit(): void {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      clientCode: ['', [Validators.required, Validators.pattern('^[0-9]{6}$')]],
      password: ['', Validators.required]
    });

    this.loginForm.valueChanges.subscribe(() => {
      this.message = null;
    });
  }

  onLogin() {
    this.message = null;

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;

    this.clientService.login(this.loginForm.value).subscribe({
      next: (res: any) => {
        const token = this.extractToken(res);

        if (!token) {
          this.message = 'Invalid login response (token missing)';
          this.isLoading = false;
          return;
        }

        this.tokenService.setAccessToken(token);

        const refreshToken =
          res?.data?.refreshToken || res?.refreshToken || res?.data?.refresh_token;
        if (refreshToken) {
          this.tokenService.setRefreshToken(refreshToken);
        }

        const role = this.extractRole(res, token);
        if (role) {
          localStorage.setItem('role', role);
        }

        const clientCode = res?.data?.clientCode || res?.clientCode;
        if (clientCode) {
          localStorage.setItem('clientCode', clientCode.toString());
        }

        this.router.navigate(['/layout/dashboard']).then((navigated) => {
          if (!navigated) {
            this.message =
              role
                ? 'Login succeeded, but dashboard navigation was blocked.'
                : 'Login succeeded, but no allowed role was found for dashboard access.';
          }
        });

        this.isLoading = false;
      },
      error: (err) => {
        this.message = err.error?.message || 'Login failed';
        this.isLoading = false;

        setTimeout(() => {
          this.message = null;
        }, 4000);
      }
    });
  }

  closePopup() {
    this.message = null;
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
