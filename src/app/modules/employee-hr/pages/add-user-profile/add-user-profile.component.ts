import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { finalize } from 'rxjs/operators';
import { UserProfileService } from '../../services/user-profile.service';
import {
  UserAddressRequest,
  UserCareerRequest,
  UserEducationRequest,
  UserEmergencyRequest,
  UserPersonalRequest,
} from '../../models/user-profile-api.model';

type PersonalForm = {
  firstName: FormControl<string>;
  lastName: FormControl<string>;
  email: FormControl<string>;
  phone: FormControl<string>;
  dateOfBirth: FormControl<string>;
  gender: FormControl<string>;
  maritalStatus: FormControl<string>;

  // ✅ ADD THIS
  designation: FormControl<string>;
};

type AddressForm = {
  line1: FormControl<string>;
  line2: FormControl<string>;
  city: FormControl<string>;
  state: FormControl<string>;
  country: FormControl<string>;
  postalCode: FormControl<string>;
};

type EducationForm = {
  highestQualification: FormControl<string>;
  specialization: FormControl<string>;
  university: FormControl<string>;
  passedOutYear: FormControl<number>;
};

type CareerForm = {
  skills: FormControl<string>;
  certifications: FormControl<string>;
  linkedInUrl: FormControl<string>;
  resumeUrl: FormControl<string>;
};

type EmergencyForm = {
  name: FormControl<string>;
  relation: FormControl<string>;
  phone: FormControl<string>;
  alternatePhone: FormControl<string>;
};

@Component({
  selector: 'app-add-user-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, MatSnackBarModule],
  templateUrl: './add-user-profile.component.html',
  styleUrl: './add-user-profile.component.scss',
})
export class AddUserProfileComponent {
  private readonly phoneRegex = /^[6-9]\d{9}$/;
  private readonly pincodeRegex = /^\d{5,6}$/;
  private readonly yearRegex = /^(19|20)\d{2}$/;
  private readonly urlRegex = /^https?:\/\/.+/i;

readonly personalForm: FormGroup<PersonalForm> = this.formBuilder.group({
  firstName: this.formBuilder.nonNullable.control('', Validators.required),
  lastName: this.formBuilder.nonNullable.control('', Validators.required),
  email: this.formBuilder.nonNullable.control('', [Validators.required, Validators.email]),
  phone: this.formBuilder.nonNullable.control('', [Validators.required, Validators.pattern(this.phoneRegex)]),
  dateOfBirth: this.formBuilder.nonNullable.control('', Validators.required),
  gender: this.formBuilder.nonNullable.control('MALE', Validators.required),
  maritalStatus: this.formBuilder.nonNullable.control('SINGLE', Validators.required),

  // ✅ ADD THIS
  designation: this.formBuilder.nonNullable.control('', Validators.required),
});

  readonly addressForm: FormGroup<AddressForm> = this.formBuilder.group({
    line1: this.formBuilder.nonNullable.control('', Validators.required),
    line2: this.formBuilder.nonNullable.control('', Validators.required),
    city: this.formBuilder.nonNullable.control('', Validators.required),
    state: this.formBuilder.nonNullable.control('', Validators.required),
    country: this.formBuilder.nonNullable.control('', Validators.required),
    postalCode: this.formBuilder.nonNullable.control('', [Validators.required, Validators.pattern(this.pincodeRegex)]),
  });

  readonly educationForm: FormGroup<EducationForm> = this.formBuilder.group({
    highestQualification: this.formBuilder.nonNullable.control('', Validators.required),
    specialization: this.formBuilder.nonNullable.control('', Validators.required),
    university: this.formBuilder.nonNullable.control('', Validators.required),
    passedOutYear: this.formBuilder.nonNullable.control(new Date().getFullYear(), [
      Validators.required,
      Validators.pattern(this.yearRegex),
    ]),
  });

  readonly careerForm: FormGroup<CareerForm> = this.formBuilder.group({
    skills: this.formBuilder.nonNullable.control('', Validators.required),
    certifications: this.formBuilder.nonNullable.control('', Validators.required),
    linkedInUrl: this.formBuilder.nonNullable.control('', Validators.pattern(this.urlRegex)),
    resumeUrl: this.formBuilder.nonNullable.control('', Validators.pattern(this.urlRegex)),
  });

  readonly emergencyForm: FormGroup<EmergencyForm> = this.createEmergencyForm();

  readonly savingState = {
    personal: false,
    address: false,
    education: false,
    career: false,
    emergency: false,
  };

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly userProfileService: UserProfileService,
    private readonly snackBar: MatSnackBar,
    private readonly router: Router
  ) {}

  createEmergencyForm(): FormGroup<EmergencyForm> {
    return this.formBuilder.group({
      name: this.formBuilder.nonNullable.control('', Validators.required),
      relation: this.formBuilder.nonNullable.control('', Validators.required),
      phone: this.formBuilder.nonNullable.control('', [Validators.required, Validators.pattern(this.phoneRegex)]),
      alternatePhone: this.formBuilder.nonNullable.control('', Validators.pattern(this.phoneRegex)),
    });
  }

  savePersonal(): void {
    if (this.personalForm.invalid) {
      this.personalForm.markAllAsTouched();
      this.openMessage('Please fill all required personal details correctly.');
      return;
    }

    this.savingState.personal = true;
    const payload = this.personalForm.getRawValue() as UserPersonalRequest;
    this.userProfileService
      .createPersonal(payload)
      .pipe(finalize(() => (this.savingState.personal = false)))
      .subscribe({
        next: () => {
          this.personalForm.markAsPristine();
          this.openMessage('Personal details added successfully.');
        },
        error: (error) => this.handleHttpError('personal details', error, payload),
      });
  }

  saveAddress(): void {
    if (this.addressForm.invalid) {
      this.addressForm.markAllAsTouched();
      this.openMessage('Please fill all required address details correctly. Postal code must be 5 or 6 digits.');
      return;
    }

    this.savingState.address = true;
    const payload = this.addressForm.getRawValue() as UserAddressRequest;
    this.userProfileService
      .createAddress(payload)
      .pipe(finalize(() => (this.savingState.address = false)))
      .subscribe({
        next: () => {
          this.addressForm.markAsPristine();
          this.openMessage('Address details added successfully.');
        },
        error: (error) => this.handleHttpError('address details', error, payload),
      });
  }

  saveEducation(): void {
    if (this.educationForm.invalid) {
      this.educationForm.markAllAsTouched();
      this.openMessage('Please fill all required education details correctly.');
      return;
    }

    this.savingState.education = true;
    const payload = this.educationForm.getRawValue() as UserEducationRequest;
    this.userProfileService
      .createEducation(payload)
      .pipe(finalize(() => (this.savingState.education = false)))
      .subscribe({
        next: () => {
          this.educationForm.markAsPristine();
          this.openMessage('Education details added successfully.');
        },
        error: (error) => this.handleHttpError('education details', error, payload),
      });
  }

  saveCareer(): void {
    if (this.careerForm.invalid) {
      this.careerForm.markAllAsTouched();
      this.openMessage(
        'Please fill required career details correctly. LinkedIn and Resume should be valid URLs, or leave them blank.'
      );
      return;
    }

    this.savingState.career = true;
    const rawValue = this.careerForm.getRawValue();
    const payload: UserCareerRequest = {
      ...rawValue,
      certifications: rawValue.certifications.trim(),
      linkedInUrl: this.normalizeOptionalUrl(rawValue.linkedInUrl),
      resumeUrl: this.normalizeOptionalUrl(rawValue.resumeUrl),
      skills: rawValue.skills
        .split(',')
        .map((skill) => skill.trim())
        .filter(Boolean),
    };

    this.userProfileService
      .createCareer(payload)
      .pipe(finalize(() => (this.savingState.career = false)))
      .subscribe({
        next: () => {
          this.careerForm.markAsPristine();
          this.openMessage('Career details added successfully.');
        },
        error: (error) => this.handleHttpError('career details', error, payload),
      });
  }

  saveEmergency(): void {
    if (this.emergencyForm.invalid) {
      this.emergencyForm.markAllAsTouched();
      this.openMessage('Please fill emergency contact name, relationship, and a valid 10-digit phone number.');
      return;
    }

    this.savingState.emergency = true;
    const request = this.emergencyForm.getRawValue() as UserEmergencyRequest;

    this.userProfileService
      .createEmergency(request)
      .pipe(finalize(() => (this.savingState.emergency = false)))
      .subscribe({
        next: () => {
          this.emergencyForm.markAsPristine();
          this.openMessage('Emergency contact details added successfully.');
        },
        error: (error) => {
          this.handleHttpError('emergency contact details', error, request);
        },
    });
  }

  viewUserDetails(): void {
    this.router.navigate(['/my-hr-space/user-details']);
  }

  private openMessage(message: string): void {
    this.snackBar.open(message, 'Close', { duration: 2800 });
  }

  private normalizeOptionalUrl(value: string): string {
    const normalized = value.trim();

    if (!normalized || ['na', 'n/a', '-'].includes(normalized.toLowerCase())) {
      return '';
    }

    return normalized;
  }

  private handleHttpError(section: string, error: unknown, payload: unknown): void {
    console.error(`Failed to save ${section}.`, { payload, error });

    if (error instanceof HttpErrorResponse) {
      const backendMessage =
        (typeof error.error === 'string' && error.error) ||
        error.error?.message ||
        error.error?.error ||
        error.message;

      this.openMessage(`Failed to save ${section}: ${backendMessage}`);
      return;
    }

    this.openMessage(`Failed to save ${section}.`);
  }
}
