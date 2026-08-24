import { Component, NgZone } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
} from '@angular/forms';
import { Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule, Location } from '@angular/common';
import { passwordMatchValidator } from './password-match.validator';
import { TokenService } from 'src/app/core/services/tokenservice/token.service';
import { MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from 'src/app/core/services/authservice/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    CommonModule,
  ],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss'],
})
export class RegisterComponent {
  registerForm: FormGroup;
  hidePassword = true;
  hideConfirmPassword = true;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService,
    private location: Location,
    private tokenService: TokenService,
    public dialogRef: MatDialogRef<RegisterComponent>,
    private snackBar: MatSnackBar,
    private ngZone: NgZone
  ) {
    this.registerForm = this.fb.group(
      {
        firstName: ['', Validators.required],
        lastName: ['', Validators.required],
        username: ['', [Validators.required, Validators.minLength(3)]],
        email: ['', [Validators.required, Validators.email]],
        mobile_no: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],

        // ✅ NEW FIELD
        companyName: ['', Validators.required],

        password: [
          '',
          [
            Validators.required,
            Validators.minLength(6),
            Validators.pattern('^(?=.*[A-Za-z])(?=.*\\d)[A-Za-z\\d]{6,}$'),
          ],
        ],
        confirmPassword: ['', Validators.required],
      },
      { validators: passwordMatchValidator }
    );
  }

  onRegister() {
    if (
      this.registerForm.valid &&
      !this.registerForm.hasError('passwordMismatch')
    ) {
      const userData = { ...this.registerForm.value };
      delete userData.confirmPassword;

      console.log('Payload:', userData); // 🔍 DEBUG

      this.authService.register(userData).subscribe({
        next: (response: any) => {
          const data = response?.data || response;

          this.snackBar.open(
            `Registration successful! Client Code: ${data.clientCode}`,
            'Close',
            { duration: 4000, panelClass: ['success-snackbar'] }
          );

          // store tokens if present
          if (data?.accessToken && data?.refreshToken) {
            this.tokenService.storeTokens(
              data.accessToken,
              data.refreshToken
            );
          }

          this.dialogRef.close();

          this.ngZone.run(() => {
            this.router.navigate(['/layout/dashboard']);
          });
        },
        error: (error) => {
          console.error(error);
          this.snackBar.open(
            error?.error?.message || 'Registration failed',
            'Close',
            { duration: 3000, panelClass: ['error-snackbar'] }
          );
        },
      });
    } else {
      this.registerForm.markAllAsTouched();
      this.snackBar.open('Fix form errors', 'Close', {
        duration: 3000,
        panelClass: ['error-snackbar'],
      });
    }
  }

  togglePasswordVisibility() {
    this.hidePassword = !this.hidePassword;
  }

  toggleConfirmPasswordVisibility() {
    this.hideConfirmPassword = !this.hideConfirmPassword;
  }

  mismatchError() {
    return (
      this.registerForm.get('confirmPassword')?.touched &&
      this.registerForm.hasError('passwordMismatch')
    );
  }

  navigateBack() {
    this.location.back();
  }
}