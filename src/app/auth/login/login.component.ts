import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
  NgZone,
  AfterViewInit,
  Optional,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from 'src/app/core/services/authservice/auth.service';
import { TokenService } from 'src/app/core/services/tokenservice/token.service';
import { ForgotPasswordPopupComponent } from '../forgot-password-popup/forgot-password-popup.component';
import { Location } from '@angular/common';
import { NavigationService } from 'src/app/core/services/navigationservice/navigation.service';
import { jwtDecode } from 'jwt-decode';

declare global {
  interface Window {
    google: any;
  }
}

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatButtonModule,
    CommonModule,
    MatDialogModule,
  ],
})
export class LoginComponent implements OnInit, AfterViewInit {
  @Input() isSwitchAccountMode = false;
  @Output() loginSuccess = new EventEmitter<void>();

  hidePassword: boolean = true;
  loginForm: FormGroup;
  errorMessage: string = '';

  constructor(
    private fb: FormBuilder,
    private router: Router,
    public dialog: MatDialog,
    private authService: AuthService,
    private tokenService: TokenService,
    private snackBar: MatSnackBar,
    private location: Location,
    private navigationService: NavigationService,
    private ngZone: NgZone,
    private http: HttpClient,
    // ✅ @Optional() prevents crash when LoginComponent is NOT opened as a dialog
    @Optional() public dialogRef: MatDialogRef<LoginComponent>
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required]],
      password: [
        '',
        [
          Validators.required,
          Validators.minLength(6),
          Validators.pattern('^[a-zA-Z0-9]*$'),
        ],
      ],
      rememberMe: [false],
    });
  }

  ngOnInit(): void {
    if (window.google && window.google.accounts?.id) {
      window.google.accounts.id.initialize({
        client_id: '282387866257-nkoqplsvhptndjn1e8spi3aaio7vkr3g.apps.googleusercontent.com',
        callback: this.handleCredentialResponse.bind(this),
      });
    } else {
      console.warn('Google Sign-In SDK not loaded.');
    }
  }

  ngAfterViewInit(): void {
    if (
      window.google &&
      window.google.accounts?.id &&
      document.getElementById('google-signin-button')
    ) {
      window.google.accounts.id.renderButton(
        document.getElementById('google-signin-button'),
        { theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular' }
      );
    }
  }

  onLogin(): void {
    if (this.loginForm.valid) {
      const email = this.loginForm.get('email')?.value ?? '';
      const password = this.loginForm.get('password')?.value ?? '';

      this.authService.login({ username: email, password }).subscribe({
        next: (response) => {
          console.log('Login successful', response);

          // Store tokens
          const data = response?.data || response;
          this.tokenService.storeTokens(data.accessToken, data.refreshToken);

          this.snackBar.open('Login Successful!', 'Close', {
            duration: 3000,
            panelClass: ['success-snackbar'],
          });

          // ✅ Safe close — only close dialog if it was opened as one
          if (this.dialogRef) {
            this.dialogRef.close();
          }

          // ✅ Navigate to dashboard
          this.ngZone.run(() => {
            this.router.navigate(['/layout/dashboard']);
          });

          if (this.isSwitchAccountMode) {
            this.loginSuccess.emit();
          }
        },
        error: (error) => this.handleLoginError(error),
      });
    } else {
      this.loginForm.markAllAsTouched();
      this.snackBar.open('Please fill in all required fields correctly.', 'Close', {
        duration: 3000,
        panelClass: ['error-snackbar'],
      });
    }
  }

  handleCredentialResponse(response: any): void {
    this.sendGoogleTokenToBackend(response.credential);
  }

  sendGoogleTokenToBackend(token: string): void {
    this.authService.googleLogin(token).subscribe({
      next: (response: any) => {
        this.tokenService.storeTokens(
          response.data.accessToken,
          response.data.refreshToken
        );
        this.snackBar.open('Google Login Successful!', 'Close', {
          duration: 3000,
          panelClass: ['success-snackbar'],
        });

        // ✅ Safe close
        if (this.dialogRef) {
          this.dialogRef.close();
        }

        this.ngZone.run(() => {
          this.router.navigate(['/layout/dashboard']);
        });
      },
      error: (error) => {
        console.error('Google Sign-In failed:', error);
        this.snackBar.open('Google login failed.', 'Close', {
          duration: 3000,
          panelClass: ['error-snackbar'],
        });
      },
    });
  }

  private handleLoginError(error: any): void {
    console.error('Login error:', error);

    let message = 'An unexpected error occurred.';
    if (error?.status === 401) {
      message = 'Invalid username or password.';
    } else if (error?.status >= 500) {
      message = error?.message || 'Server error occurred. Please try again later.';
    } else if (error?.message) {
      message = error.message;
    }

    this.snackBar.open(message, 'Close', {
      duration: 3000,
      panelClass: ['error-snackbar'],
    });
  }

  ForgotPassword(): void {
    // ✅ Safe close
    if (this.dialogRef) {
      this.dialogRef.close();
    }
    this.dialog.open(ForgotPasswordPopupComponent, {
      width: '450px',
      panelClass: 'attractive-dialog-panel',
      disableClose: false,
    });
  }

  togglePasswordVisibility(): void {
    this.hidePassword = !this.hidePassword;
  }

  passwordLengthError(): boolean {
    return (
      (this.loginForm.get('password')?.hasError('minlength') ?? false) &&
      (this.loginForm.get('password')?.touched ?? false)
    );
  }

  passwordAlphanumericError(): boolean {
    return (
      (this.loginForm.get('password')?.hasError('pattern') ?? false) &&
      (this.loginForm.get('password')?.touched ?? false)
    );
  }

  navigateBack(): void {
    this.location.back();
  }
}