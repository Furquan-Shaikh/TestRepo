import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ClientService } from 'src/app/core/services/client/clientservice.service';

@Component({
  selector: 'app-signup',
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.scss'],
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule]
})
export class SignupComponent implements OnInit {

  clientForm!: FormGroup;

  certificateFile!: File;
  logoFile!: File;
  errorMessage: string | null = null;
  certificateFileName: string = '';
  logoFileName: string = '';

  domains: string[] = ['IT', 'Finance', 'Healthcare', 'Education'];
  countries: string[] = ['USA', 'India', 'UK', 'Canada'];

  showSuccessCard: boolean = false;
  generatedCompanyId: string = '';

  constructor(
    private fb: FormBuilder,
    private snackBar: MatSnackBar,
    private router: Router,
    private clientService: ClientService
  ) {}

  ngOnInit(): void {
    this.clientForm = this.fb.group({
      companyName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      countryCode: ['+1'],
      mobile: ['', [Validators.required, Validators.pattern('^[0-9]+$')]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      domain: ['', Validators.required],
      address: ['', Validators.required],
      country: ['', Validators.required],
      state: ['', Validators.required],
      postalCode: ['', Validators.required]
    });
  }

  onFileSelect(event: any, type: string) {
    const file = event.target.files[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      this.snackBar.open('Only PDF allowed', 'Close', { duration: 3000 });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      this.snackBar.open('File must be below 10MB', 'Close', { duration: 3000 });
      return;
    }

    if (type === 'certificate') {
      this.certificateFile = file;
      this.certificateFileName = file.name;
    }

    if (type === 'logo') {
      this.logoFile = file;
      this.logoFileName = file.name;
    }
  }

  onSave() {
    this.errorMessage = null;
    if (this.clientForm.invalid || !this.certificateFile || !this.logoFile) {
      this.clientForm.markAllAsTouched();
      this.snackBar.open('All fields and files are required', 'Close', {
        duration: 3000
      });
      return;
    }

    const formData = new FormData();
    const companyName = this.clientForm.value.companyName?.trim() ?? '';
    const email = this.clientForm.value.email?.trim() ?? '';
    const countryCode = this.clientForm.value.countryCode ?? '';
    const mobile = this.clientForm.value.mobile?.trim() ?? '';
    const fullMobile = `${countryCode}${mobile}`;

    this.appendText(formData, 'companyName', companyName);
    this.appendText(formData, 'email', email);
    this.appendText(formData, 'countryCode', countryCode);
    this.appendText(formData, 'mobile', mobile);
    this.appendText(formData, 'mobileNumber', fullMobile);
    this.appendText(formData, 'phoneNumber', fullMobile);

    this.appendText(formData, 'password', this.clientForm.value.password ?? '');
    this.appendText(formData, 'domain', this.clientForm.value.domain ?? '');
    this.appendText(formData, 'address', this.clientForm.value.address ?? '');
    this.appendText(formData, 'country', this.clientForm.value.country ?? '');
    this.appendText(formData, 'state', this.clientForm.value.state ?? '');
    this.appendText(formData, 'postalCode', this.clientForm.value.postalCode ?? '');
    this.appendFile(formData, 'certificateFile', this.certificateFile);
    this.appendFile(formData, 'certificate', this.certificateFile);
    this.appendFile(formData, 'companyCertificate', this.certificateFile);
    this.appendFile(formData, 'logoFile', this.logoFile);
    this.appendFile(formData, 'logo', this.logoFile);
    this.appendFile(formData, 'companyLogo', this.logoFile);

    this.clientService.registerClient(formData).subscribe({
      
      next: (res: any) => {
        if (res.success) {
          const extractedIdMatch = res.message.match(/\d+/);
          this.generatedCompanyId = extractedIdMatch ? extractedIdMatch[0] : 'N/A';
          this.showSuccessCard = true;
        } else {
          this.snackBar.open(res.message, 'Close', { duration: 3000 });
        }

      },
      error: (err) => {
        console.error('Client registration failed:', err);
        this.errorMessage =
          err.error?.message ||
          err.error?.error ||
          err.message ||
          'Registration failed. Please try again.';
        setTimeout(() => { this.errorMessage = null;}, 4000);
      }
    });
  }

  CloseCard() {
    this.showSuccessCard = false;
    this.router.navigate(['/client/login']);
  }

   closePopup() {
    this.errorMessage = null;
  }

  onCancel() {
    this.clientForm.reset();
    this.certificateFileName = '';
    this.logoFileName = '';
  }

  private appendText(formData: FormData, key: string, value: string): void {
    formData.append(key, value);
  }

  private appendFile(formData: FormData, key: string, file: File): void {
    formData.append(key, file, file.name);
  }
}
