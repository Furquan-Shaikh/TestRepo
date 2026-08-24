import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { tap } from 'rxjs/operators';
import { FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { forkJoin, Observable, of } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import { EditableSection, EmergencyContactDetails, EmployeeProfilePayload, Gender, MaritalStatus } from '../../models/employee-profile.model';
import { UserAddressRequest, UserAddressResponse, UserCareerRequest, UserCareerResponse, UserEducationRequest, UserEducationResponse, UserEmergencyRequest, UserEmergencyResponse, UserPersonalRequest, UserPersonalResponse, UserProfileResponse } from '../../models/user-profile-api.model';
import { UserProfileService } from '../../services/user-profile.service';
import { ConfirmationDialogComponent } from 'src/app/shared/confirmation-dialog/confirmation-dialog.component';

type BasicDetailsForm = {
  firstName: FormControl<string>;
  lastName: FormControl<string>;
  designation: FormControl<string>;
  phoneNumber: FormControl<string>;
  email: FormControl<string>;
  dateOfBirth: FormControl<string>;
  gender: FormControl<Gender>;
  maritalStatus: FormControl<MaritalStatus>;
  bloodGroup: FormControl<string>;
};

type AddressDetailsForm = {
  houseNumber: FormControl<string>;
  area: FormControl<string>;
  district: FormControl<string>;
  state: FormControl<string>;
  country: FormControl<string>;
  pincode: FormControl<string>;
};

type EmergencyContactForm = {
  id: FormControl<number | null>;
  contactName: FormControl<string>;
  relation: FormControl<string>;
  contactPhoneNumber: FormControl<string>;
};

type EducationalDetailsForm = {
  highestQualification: FormControl<string>;
  specialization: FormControl<string>;
  university: FormControl<string>;
  passedOutYear: FormControl<number>;
};

type CareerDetailsForm = {
  skills: FormControl<string>;
  certifications: FormControl<string>;
  linkedInUrl: FormControl<string>;
  resumeUrl: FormControl<string>;
};

type EmployeeProfileForm = {
  basicDetails: FormGroup<BasicDetailsForm>;
  addressDetails: FormGroup<AddressDetailsForm>;
  emergencyContactDetails: FormArray<FormGroup<EmergencyContactForm>>;
  educationalDetails: FormGroup<EducationalDetailsForm>;
  careerDetails: FormGroup<CareerDetailsForm>;
};

@Component({
  selector: 'app-employee-hr-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, MatSnackBarModule],
  templateUrl: './employee-hr-profile.component.html',
  styleUrl: './employee-hr-profile.component.scss',
})
export class EmployeeHrProfileComponent implements OnInit {
  private readonly phoneRegex = /^[6-9]\d{9}$/;
  private readonly pincodeRegex = /^\d{5,6}$/;
  private readonly yearRegex = /^(19|20)\d{2}$/;
  private readonly urlRegex = /^https?:\/\/.+/i;

  readonly profileForm: FormGroup<EmployeeProfileForm> = this.formBuilder.group({
    basicDetails: this.formBuilder.group({
      firstName: this.formBuilder.nonNullable.control('', [Validators.required]),
      lastName: this.formBuilder.nonNullable.control('', [Validators.required]),
      designation: this.formBuilder.nonNullable.control('', [Validators.required]),
      phoneNumber: this.formBuilder.nonNullable.control('', [Validators.required, Validators.pattern(this.phoneRegex)]),
      email: this.formBuilder.nonNullable.control('', [Validators.required, Validators.email]),
      dateOfBirth: this.formBuilder.nonNullable.control('', [Validators.required]),
      gender: this.formBuilder.nonNullable.control<Gender>('MALE', [Validators.required]),
      maritalStatus: this.formBuilder.nonNullable.control<MaritalStatus>('SINGLE', [Validators.required]),
      bloodGroup: this.formBuilder.nonNullable.control('', [Validators.required]),
    }),
    addressDetails: this.formBuilder.group({
      houseNumber: this.formBuilder.nonNullable.control('', [Validators.required]),
      area: this.formBuilder.nonNullable.control('', [Validators.required]),
      district: this.formBuilder.nonNullable.control('', [Validators.required]),
      state: this.formBuilder.nonNullable.control('', [Validators.required]),
      country: this.formBuilder.nonNullable.control('', [Validators.required]),
      pincode: this.formBuilder.nonNullable.control('', [Validators.required, Validators.pattern(this.pincodeRegex)]),
    }),
    emergencyContactDetails: this.formBuilder.array<FormGroup<EmergencyContactForm>>([]),
    educationalDetails: this.formBuilder.group({
      highestQualification: this.formBuilder.nonNullable.control('', [Validators.required]),
      specialization: this.formBuilder.nonNullable.control('', [Validators.required]),
      university: this.formBuilder.nonNullable.control('', [Validators.required]),
      passedOutYear: this.formBuilder.nonNullable.control(new Date().getFullYear(), [Validators.required, Validators.pattern(this.yearRegex)]),
    }),
    careerDetails: this.formBuilder.group({
      skills: this.formBuilder.nonNullable.control('', [Validators.required]),
      certifications: this.formBuilder.nonNullable.control('', [Validators.required]),
      linkedInUrl: this.formBuilder.nonNullable.control('', [Validators.pattern(this.urlRegex)]),
      resumeUrl: this.formBuilder.nonNullable.control('', [Validators.pattern(this.urlRegex)]),
    }),
  });

  readonly sectionEditState: Record<EditableSection, boolean> = {
    basicDetails: false,
    addressDetails: false,
    emergencyContactDetails: false,
    educationalDetails: false,
    careerDetails: false,
  };

  readonly sectionSavingState: Record<EditableSection, boolean> = {
    basicDetails: false,
    addressDetails: false,
    emergencyContactDetails: false,
    educationalDetails: false,
    careerDetails: false,
  };

  currentEditingSection: EditableSection | null = null;
  private initialProfileSnapshot: EmployeeProfilePayload | null = null;
  private educationRecordId: number | null = null;
  private emergencyRecordIds: number[] = [];
  isProfileLoading = false;
  isProfileLoadFailed = false;
  isUsingPreviewData = false;

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly userProfileService: UserProfileService,
    private readonly dialog: MatDialog,
    private readonly snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.initializeReadonlyState();
    this.loadProfileData();
  }

  retryLoadProfile(): void {
    this.loadProfileData();
  }

  anySectionEditing(): boolean {
    return !!this.currentEditingSection;
  }

  hasEmergencyContacts(): boolean {
    return this.profileForm.controls.emergencyContactDetails.length > 0;
  }

  getEmergencyContactControls(): FormGroup<EmergencyContactForm>[] {
    return this.profileForm.controls.emergencyContactDetails.controls as FormGroup<EmergencyContactForm>[];
  }

  isSavingSection(section: EditableSection): boolean {
    return this.sectionSavingState[section];
  }
  get canShowForm(): boolean {
    return this.profileForm.enabled || this.profileForm.disabled;
  }

  toggleEditMode(section: EditableSection): void {
    if (this.isAnySectionSaving() || this.currentEditingSection === section) return;
    if (this.currentEditingSection) {
      const sectionInEdit = this.currentEditingSection;
      if (this.hasUnsavedChanges(sectionInEdit)) return this.askDiscardChanges(sectionInEdit, section);
      this.cancelEdit(sectionInEdit);
    }
    this.sectionEditState[section] = true;
    this.currentEditingSection = section;
    this.enableSectionControls(section);
  }

  cancelEdit(section: EditableSection): void {
    if (this.sectionSavingState[section]) return;
    this.restoreSectionFromPersistedData(section);
    this.disableSectionControls(section);
    this.getSectionControl(section).markAsPristine();
    this.sectionEditState[section] = false;
    if (this.currentEditingSection === section) this.currentEditingSection = null;
  }

  onSubmit(section: EditableSection): void {
    if (this.sectionSavingState[section] || !this.isEditableSectionValid(section)) return;
    const request = this.buildSectionUpdateRequest(section);
    if (!request) return;
    this.sectionSavingState[section] = true;
    request.pipe(finalize(() => (this.sectionSavingState[section] = false))).subscribe({
      next: (response) => {
        this.applySaveResponse(section, response);
        this.disableSectionControls(section);
        this.getSectionControl(section).markAsPristine();
        this.sectionEditState[section] = false;
        if (this.currentEditingSection === section) this.currentEditingSection = null;
        this.snackBar.open(`${this.getSectionLabel(section)} saved successfully.`, 'Close', { duration: 2600 });
      },
      error: (error: unknown) => {
        console.error(`Failed to save ${section}.`, error);
        this.snackBar.open(`Failed to save ${this.getSectionLabel(section)}. Please try again.`, 'Close', { duration: 3200 });
      },
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // PRIVATE — INIT & LOAD
  // ─────────────────────────────────────────────────────────────────────────────

  private initializeReadonlyState(): void {
    this.profileForm.controls.basicDetails.disable({ emitEvent: false });
    this.profileForm.controls.addressDetails.disable({ emitEvent: false });
    this.profileForm.controls.emergencyContactDetails.disable({ emitEvent: false });
    this.profileForm.controls.educationalDetails.disable({ emitEvent: false });
    this.profileForm.controls.careerDetails.disable({ emitEvent: false });
  }

  private loadProfileData(): void {
    this.isProfileLoading = true;
    this.isProfileLoadFailed = false;
    this.isUsingPreviewData = false;

    forkJoin({
      profile: this.userProfileService.getMyProfile().pipe(catchError(() => of(null))),
      personal: this.userProfileService.getMyPersonal().pipe(catchError(() => of(null))),
      education: this.userProfileService.getMyEducation().pipe(catchError(() => of([]))),
      career: this.userProfileService.getMyCareer().pipe(catchError(() => of(null))),
      address: this.userProfileService.getMyAddress().pipe(catchError(() => of(null))),
      emergency: this.userProfileService.getMyEmergency().pipe(catchError(() => of([]))),
    }).subscribe({
      next: (response) => {
        const hasAnyLiveData =
          !!response.profile ||
          !!response.personal ||
          !!response.address ||
          !!response.career ||
          response.education.length > 0 ||
          response.emergency.length > 0;

        if (!hasAnyLiveData) {
          this.applyFallbackProfileData();
          this.isProfileLoadFailed = true;
          this.isUsingPreviewData = true;
          this.isProfileLoading = false;
          this.snackBar.open('Live profile data is unavailable. Showing preview data.', 'Close', { duration: 2800 });
          return;
        }

        const payload = this.mapApiResponsesToPayload(
          response.profile,
          response.personal,
          response.address,
          response.education,
          response.career,
          response.emergency,
        );

        // ── Patch all sections from the mapped payload (single source of truth) ──
        this.profileForm.controls.basicDetails.patchValue(payload.basicDetails, { emitEvent: false });
        this.profileForm.controls.addressDetails.patchValue(payload.addressDetails, { emitEvent: false });
        this.profileForm.controls.educationalDetails.patchValue(payload.educationalDetails, { emitEvent: false });
        this.profileForm.controls.careerDetails.patchValue(
          { ...payload.careerDetails, skills: payload.careerDetails.skills.join(', ') },
          { emitEvent: false },
        );

        this.setEmergencyContactsWithIds(response.emergency);
        this.emergencyRecordIds = response.emergency.map((c) => c.id ?? -1);

        // ── Single clean education ID capture — no second patchValue ──
       const edu = Array.isArray(response.education)
  ? response.education[0]
  : response.education;

this.educationRecordId = edu?.id ?? null;

        this.initialProfileSnapshot = payload;
        this.initializeReadonlyState();
        this.profileForm.markAsPristine();
        this.isProfileLoading = false;
      },
      error: (error: unknown) => {
        console.error('Failed to load employee profile details.', error);
        this.applyFallbackProfileData();
        this.isProfileLoadFailed = true;
        this.isUsingPreviewData = true;
        this.isProfileLoading = false;
        this.snackBar.open('Profile API failed. Showing preview data.', 'Close', { duration: 2800 });
      },
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // PRIVATE — MAPPING
  // ─────────────────────────────────────────────────────────────────────────────

  private mapApiResponsesToPayload(
    profile: UserProfileResponse | null,
    personal: UserPersonalResponse | null,
    address: UserAddressResponse | null,
    education: UserEducationResponse[] | null,
    career: UserCareerResponse | null,
    emergency: UserEmergencyResponse[] | null,
  ): EmployeeProfilePayload {
    const fullName = (profile?.fullName || `${personal?.firstName || ''} ${personal?.lastName || ''}`).trim();
    const [firstNameFromProfile, ...restNames] = fullName.split(' ').filter(Boolean);
    const primaryEducation = education && education.length > 0 ? education[0] : null;

    return {
      basicDetails: {
        firstName: personal?.firstName || profile?.firstName || firstNameFromProfile || '',
        lastName: personal?.lastName || restNames.join(' ') || '',
        designation: profile?.designation || '',
        phoneNumber: personal?.phone || '',
        email: personal?.email || profile?.email || '',
        dateOfBirth: personal?.dateOfBirth || '',
        gender: this.normalizeGender(personal?.gender),
        maritalStatus: this.normalizeMaritalStatus(personal?.maritalStatus),
        bloodGroup: '',
      },
      addressDetails: {
        houseNumber: address?.line1 || '',
        area: address?.line2 || '',
        district: address?.city || '',
        state: address?.state || '',
        country: address?.country || '',
        pincode: address?.postalCode || '',
      },
      emergencyContactDetails: (emergency || []).map((contact) => ({
        contactName: contact.name || '',
        relation: contact.relation || '',
        contactPhoneNumber: contact.phone || '',
      })),
      educationalDetails: {
        highestQualification: primaryEducation?.highestQualification || '',
        specialization: primaryEducation?.specialization || '',
        university: primaryEducation?.university || '',
        passedOutYear: primaryEducation?.passedOutYear || new Date().getFullYear(),
      },
      careerDetails: {
        skills: Array.isArray(career?.skills)
          ? career.skills.map((s) => (typeof s === 'string' ? s.replace(/[\[\]]/g, '').trim() : s))
          : [],
        certifications: career?.certifications || '',
        linkedInUrl: career?.linkedInUrl || '',
        resumeUrl: career?.resumeUrl || '',
      },
    };
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // PRIVATE — FORM ARRAY HELPERS
  // ─────────────────────────────────────────────────────────────────────────────

  private setEmergencyContactsWithIds(contacts: UserEmergencyResponse[]): void {
    const formArray = this.profileForm.controls.emergencyContactDetails;
    formArray.clear();
    contacts.forEach((contact) => {
      formArray.push(
        this.formBuilder.group({
          id: this.formBuilder.control<number | null>(contact.id ?? null),
          contactName: this.formBuilder.nonNullable.control(contact.name || ''),
          relation: this.formBuilder.nonNullable.control(contact.relation || ''),
          contactPhoneNumber: this.formBuilder.nonNullable.control(contact.phone || ''),
        }),
      );
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // PRIVATE — ENABLE / DISABLE SECTIONS
  // ─────────────────────────────────────────────────────────────────────────────

  private enableSectionControls(section: EditableSection): void {
    switch (section) {
      case 'basicDetails':
        this.profileForm.controls.basicDetails.enable({ emitEvent: false });
        break;
      case 'addressDetails':
        this.profileForm.controls.addressDetails.enable({ emitEvent: false });
        break;
      case 'emergencyContactDetails':
        this.profileForm.controls.emergencyContactDetails.enable({ emitEvent: false });
        this.profileForm.controls.emergencyContactDetails.controls.forEach((c) => c.enable({ emitEvent: false }));
        break;
      case 'educationalDetails':
        this.profileForm.controls.educationalDetails.enable({ emitEvent: false });
        break;
      case 'careerDetails':
        this.profileForm.controls.careerDetails.enable({ emitEvent: false });
        break;
    }
  }

  private disableSectionControls(section: EditableSection): void {
    switch (section) {
      case 'basicDetails':
        this.profileForm.controls.basicDetails.disable({ emitEvent: false });
        break;
      case 'addressDetails':
        this.profileForm.controls.addressDetails.disable({ emitEvent: false });
        break;
      case 'emergencyContactDetails':
        this.profileForm.controls.emergencyContactDetails.controls.forEach((contactGroup) =>
          contactGroup.disable({ emitEvent: false }),
        );
        break;
      case 'educationalDetails':
        this.profileForm.controls.educationalDetails.disable({ emitEvent: false });
        break;
      case 'careerDetails':
        this.profileForm.controls.careerDetails.disable({ emitEvent: false });
        break;
    }
  }

  private getSectionControl(
    section: EditableSection,
  ):
    | FormGroup<BasicDetailsForm>
    | FormGroup<AddressDetailsForm>
    | FormArray<FormGroup<EmergencyContactForm>>
    | FormGroup<EducationalDetailsForm>
    | FormGroup<CareerDetailsForm> {
    switch (section) {
      case 'basicDetails':
        return this.profileForm.controls.basicDetails;
      case 'addressDetails':
        return this.profileForm.controls.addressDetails;
      case 'emergencyContactDetails':
        return this.profileForm.controls.emergencyContactDetails;
      case 'educationalDetails':
        return this.profileForm.controls.educationalDetails;
      case 'careerDetails':
      default:
        return this.profileForm.controls.careerDetails;
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // PRIVATE — DISCARD DIALOG
  // ─────────────────────────────────────────────────────────────────────────────

  private askDiscardChanges(currentSection: EditableSection, nextSection: EditableSection): void {
    const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '420px',
      disableClose: true,
      data: {
        title: 'Unsaved Changes',
        message: 'You have unsaved changes in this card. Do you want to discard them?',
        confirmLabel: 'Discard',
        cancelLabel: 'Keep Editing',
      },
    });
    dialogRef.afterClosed().subscribe((shouldDiscard: boolean) => {
      if (!shouldDiscard) {
        this.snackBar.open('Kept your unsaved changes. Continue editing this card.', 'Close', { duration: 2600 });
        return;
      }
      this.cancelEdit(currentSection);
      this.sectionEditState[nextSection] = true;
      this.currentEditingSection = nextSection;
      this.enableSectionControls(nextSection);
      this.snackBar.open('Unsaved changes were discarded.', 'Close', { duration: 2600 });
    });
  }

  private hasUnsavedChanges(section: EditableSection): boolean {
    return this.getSectionControl(section).dirty;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // PRIVATE — VALIDATION
  // ─────────────────────────────────────────────────────────────────────────────

  private isEditableSectionValid(section: EditableSection): boolean {
    switch (section) {
      case 'basicDetails': {
        const phoneControl = this.profileForm.controls.basicDetails.controls.phoneNumber;
        const maritalStatusControl = this.profileForm.controls.basicDetails.controls.maritalStatus;
        phoneControl.markAsTouched();
        maritalStatusControl.markAsTouched();
        const isValid = phoneControl.valid && maritalStatusControl.valid;
        if (!isValid) this.snackBar.open('Please enter valid Phone Number and Marital Status.', 'Close', { duration: 3000 });
        return isValid;
      }
      case 'addressDetails': {
        const sectionControl = this.profileForm.controls.addressDetails;
        sectionControl.markAllAsTouched();
        if (sectionControl.invalid)
          this.snackBar.open(
            'Please fill all required Address details correctly. Pincode must be 5 or 6 digits.',
            'Close',
            { duration: 3200 },
          );
        return sectionControl.valid;
      }
      case 'emergencyContactDetails': {
        const sectionControl = this.profileForm.controls.emergencyContactDetails;
        sectionControl.markAllAsTouched();
        if (sectionControl.invalid)
          this.snackBar.open('Please fill all emergency contact fields correctly.', 'Close', { duration: 3000 });
        return sectionControl.valid;
      }
      case 'educationalDetails': {
        const sectionControl = this.profileForm.controls.educationalDetails;
        sectionControl.markAllAsTouched();
        if (sectionControl.invalid)
          this.snackBar.open('Please fill education details correctly.', 'Close', { duration: 3000 });
        return sectionControl.valid;
      }
      case 'careerDetails': {
        const sectionControl = this.profileForm.controls.careerDetails;
        
        sectionControl.markAllAsTouched();
        if (sectionControl.invalid)
          this.snackBar.open(
            'Please fill required Career details correctly. URLs must be valid or left blank.',
            'Close',
            { duration: 3200 },
          );
        return sectionControl.valid;
      }
      default:
        return true;
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // PRIVATE — BUILD API REQUEST
  // ─────────────────────────────────────────────────────────────────────────────

  private buildSectionUpdateRequest(section: EditableSection): Observable<unknown> | null {
    switch (section) {

      // ── BASIC ──────────────────────────────────────────────────────────────
      case 'basicDetails':
        return this.userProfileService.updateMyPersonal({
          firstName: this.profileForm.controls.basicDetails.controls.firstName.value,
          lastName: this.profileForm.controls.basicDetails.controls.lastName.value,
          email: this.profileForm.controls.basicDetails.controls.email.value,
          phone: this.profileForm.controls.basicDetails.controls.phoneNumber.value,
          dateOfBirth: this.profileForm.controls.basicDetails.controls.dateOfBirth.value,
          gender: this.profileForm.controls.basicDetails.controls.gender.value,
          maritalStatus: this.profileForm.controls.basicDetails.controls.maritalStatus.value,
          designation: this.profileForm.controls.basicDetails.controls.designation.value,
        });

      // ── ADDRESS ────────────────────────────────────────────────────────────
      case 'addressDetails':
        return this.userProfileService.updateMyAddress({
          line1: this.profileForm.controls.addressDetails.controls.houseNumber.value,
          line2: this.profileForm.controls.addressDetails.controls.area.value,
          city: this.profileForm.controls.addressDetails.controls.district.value,
          state: this.profileForm.controls.addressDetails.controls.state.value,
          country: this.profileForm.controls.addressDetails.controls.country.value,
          postalCode: this.profileForm.controls.addressDetails.controls.pincode.value,
        });

      // ── EDUCATION ──────────────────────────────────────────────────────────
      case 'educationalDetails': {
        const payload: UserEducationRequest = {
          highestQualification: this.profileForm.controls.educationalDetails.controls.highestQualification.value,
          specialization: this.profileForm.controls.educationalDetails.controls.specialization.value,
          university: this.profileForm.controls.educationalDetails.controls.university.value,
          passedOutYear: this.profileForm.controls.educationalDetails.controls.passedOutYear.value,
        };

        if (this.educationRecordId && this.educationRecordId > 0) {
          return this.userProfileService.updateMyEducation(this.educationRecordId, payload);
        }

        return this.userProfileService.createMyEducation(payload).pipe(
          tap((res: UserEducationResponse | UserEducationResponse[]) => {
            const record = Array.isArray(res) ? res[0] : res;
            this.educationRecordId = record?.id ?? null;
          }),
        );
      }

      // ── EMERGENCY CONTACTS ─────────────────────────────────────────────────
      case 'emergencyContactDetails': {
        const contacts = this.profileForm.controls.emergencyContactDetails.getRawValue();

        return forkJoin(
          contacts.map((contact) => {
            const payload: UserEmergencyRequest = {
              name: contact.contactName,
              relation: contact.relation,
              phone: contact.contactPhoneNumber,
            };

            if (contact.id !== null && contact.id !== undefined && contact.id > 0) {
              return this.userProfileService.updateMyEmergency(contact.id, payload);
            }

            return this.userProfileService.createMyEmergency(payload);
          }),
        );
      }

      // ── CAREER ─────────────────────────────────────────────────────────────
      case 'careerDetails':
        return this.userProfileService.updateMyCareer({
          skills: this.profileForm.controls.careerDetails.controls.skills.value
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          certifications: this.profileForm.controls.careerDetails.controls.certifications.value,
          linkedInUrl: this.normalizeOptionalUrl(this.profileForm.controls.careerDetails.controls.linkedInUrl.value),
          resumeUrl: this.normalizeOptionalUrl(this.profileForm.controls.careerDetails.controls.resumeUrl.value),
        });

      default:
        return null;
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // PRIVATE — APPLY SAVE RESPONSE
  // ─────────────────────────────────────────────────────────────────────────────

  private applySaveResponse(section: EditableSection, response: unknown): void {
    switch (section) {

      case 'basicDetails': {
        const personal = response as UserPersonalResponse;
        this.profileForm.controls.basicDetails.patchValue(
          {
            firstName: personal.firstName,
            lastName: personal.lastName,
            email: personal.email,
            phoneNumber: personal.phone,
            dateOfBirth: personal.dateOfBirth,
            gender: this.normalizeGender(personal.gender),
            maritalStatus: this.normalizeMaritalStatus(personal.maritalStatus),
            designation: personal.designation,
          },
          { emitEvent: false },
        );
        break;
      }

      case 'addressDetails': {
        const address = response as UserAddressResponse;
        this.profileForm.controls.addressDetails.patchValue(
          {
            houseNumber: address.line1,
            area: address.line2 || '',
            district: address.city,
            state: address.state,
            country: address.country,
            pincode: address.postalCode,
          },
          { emitEvent: false },
        );
        break;
      }

      case 'emergencyContactDetails': {
        const responses = response as UserEmergencyResponse[];
        this.setEmergencyContactsWithIds(responses);
        this.emergencyRecordIds = responses.map((r) => r.id ?? -1);
        break;
      }

      case 'educationalDetails': {
        const raw = response as UserEducationResponse | UserEducationResponse[] | null;
        const edu = Array.isArray(raw) ? raw[0] ?? null : raw;

        if (!edu) return;

        if (edu.id !== null && edu.id !== undefined && edu.id > 0) {
          this.educationRecordId = edu.id;
        }

        this.profileForm.controls.educationalDetails.patchValue(
          {
            highestQualification: edu.highestQualification,
            specialization: edu.specialization,
            university: edu.university,
            passedOutYear: edu.passedOutYear,
          },
          { emitEvent: false },
        );
        break;
      }

      case 'careerDetails': {
        const career = response as UserCareerResponse;
        this.profileForm.controls.careerDetails.patchValue(
          {
            skills: (career.skills || []).join(', '),
            certifications: career.certifications,
            linkedInUrl: career.linkedInUrl || '',
            resumeUrl: career.resumeUrl || '',
          },
          { emitEvent: false },
        );
        break;
      }
    }

    this.updateSnapshotFromForm(section);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // PRIVATE — SNAPSHOT
  // ─────────────────────────────────────────────────────────────────────────────

  private updateSnapshotFromForm(section: EditableSection): void {
    if (!this.initialProfileSnapshot) return;
    switch (section) {
      case 'basicDetails':
        this.initialProfileSnapshot.basicDetails = this.profileForm.controls.basicDetails.getRawValue();
        break;
      case 'addressDetails':
        this.initialProfileSnapshot.addressDetails = this.profileForm.controls.addressDetails.getRawValue();
        break;
      case 'emergencyContactDetails':
        this.initialProfileSnapshot.emergencyContactDetails = this.profileForm.controls.emergencyContactDetails
          .getRawValue()
          .map(({ contactName, relation, contactPhoneNumber }) => ({ contactName, relation, contactPhoneNumber }));
        break;
      case 'educationalDetails':
        this.initialProfileSnapshot.educationalDetails = this.profileForm.controls.educationalDetails.getRawValue();
        break;
      case 'careerDetails':
        this.initialProfileSnapshot.careerDetails = {
          ...this.profileForm.controls.careerDetails.getRawValue(),
          skills: this.profileForm.controls.careerDetails.controls.skills
            .getRawValue()
            .split(',')
            .map((skill) => skill.trim())
            .filter(Boolean),
        };
        break;
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // PRIVATE — RESTORE FROM SNAPSHOT (CANCEL)
  // ─────────────────────────────────────────────────────────────────────────────

  private restoreSectionFromPersistedData(section: EditableSection): void {
    if (!this.initialProfileSnapshot) return;
    switch (section) {
      case 'basicDetails':
        this.profileForm.controls.basicDetails.patchValue(this.initialProfileSnapshot.basicDetails, { emitEvent: false });
        break;
      case 'addressDetails':
        this.profileForm.controls.addressDetails.patchValue(this.initialProfileSnapshot.addressDetails, { emitEvent: false });
        break;
      case 'emergencyContactDetails': {
        const restored = this.initialProfileSnapshot.emergencyContactDetails.map((contact, index) => ({
          id: this.emergencyRecordIds[index] ?? null,
          name: contact.contactName,
          relation: contact.relation,
          phone: contact.contactPhoneNumber,
        }));
        this.setEmergencyContactsWithIds(restored);
        break;
      }
      case 'educationalDetails':
        this.profileForm.controls.educationalDetails.patchValue(this.initialProfileSnapshot.educationalDetails, { emitEvent: false });
        break;
      case 'careerDetails':
        this.profileForm.controls.careerDetails.patchValue(
          { ...this.initialProfileSnapshot.careerDetails, skills: this.initialProfileSnapshot.careerDetails.skills.join(', ') },
          { emitEvent: false },
        );
        break;
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // PRIVATE — FALLBACK / PREVIEW DATA
  // ─────────────────────────────────────────────────────────────────────────────

  private applyFallbackProfileData(): void {
    const fallbackProfile: EmployeeProfilePayload = {
      basicDetails: {
        firstName: 'Preview',
        lastName: 'User',
        designation: 'Software Engineer',
        phoneNumber: '9876543210',
        email: 'preview.user@company.com',
        dateOfBirth: '1998-08-15',
        gender: 'MALE',
        maritalStatus: 'SINGLE',
        bloodGroup: 'B+',
      },
      addressDetails: {
        houseNumber: '12-4-567',
        area: 'Madhapur',
        district: 'Hyderabad',
        state: 'Telangana',
        country: 'India',
        pincode: '500081',
      },
      emergencyContactDetails: [{ contactName: 'Ravi Kumar', relation: 'Brother', contactPhoneNumber: '9123456789' }],
      educationalDetails: {
        highestQualification: 'B.Tech',
        specialization: 'Computer Science',
        university: 'JNTU Hyderabad',
        passedOutYear: 2021,
      },
      careerDetails: {
        skills: ['Angular', 'Java', 'Spring Boot'],
        certifications: 'Oracle Java SE 11',
        linkedInUrl: 'https://www.linkedin.com/in/preview-user',
        resumeUrl: 'https://example.com/resume-preview.pdf',
      },
    };

    this.profileForm.controls.basicDetails.patchValue(fallbackProfile.basicDetails, { emitEvent: false });
    this.profileForm.controls.addressDetails.patchValue(fallbackProfile.addressDetails, { emitEvent: false });
    this.profileForm.controls.educationalDetails.patchValue(fallbackProfile.educationalDetails, { emitEvent: false });
    this.profileForm.controls.careerDetails.patchValue(
      { ...fallbackProfile.careerDetails, skills: fallbackProfile.careerDetails.skills.join(', ') },
      { emitEvent: false },
    );

    this.setEmergencyContactsWithIds(
      fallbackProfile.emergencyContactDetails.map((contact) => ({
        id: -1,
        name: contact.contactName,
        relation: contact.relation,
        phone: contact.contactPhoneNumber,
      })),
    );

    this.initialProfileSnapshot = fallbackProfile;
    this.educationRecordId = null;
    this.emergencyRecordIds = fallbackProfile.emergencyContactDetails.map(() => -1);
    this.initializeReadonlyState();
    this.profileForm.markAsPristine();
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // PRIVATE — HELPERS
  // ─────────────────────────────────────────────────────────────────────────────

  private getSectionLabel(section: EditableSection): string {
    switch (section) {
      case 'basicDetails': return 'Personal details';
      case 'addressDetails': return 'Address details';
      case 'emergencyContactDetails': return 'Emergency contacts';
      case 'educationalDetails': return 'Educational details';
      case 'careerDetails': return 'Career details';
      default: return 'Profile section';
    }
  }

  private isAnySectionSaving(): boolean {
    return Object.values(this.sectionSavingState).some((isSaving) => isSaving);
  }

  private normalizeOptionalUrl(value: string): string {
    const normalized = value.trim();
    if (!normalized || ['na', 'n/a', '-'].includes(normalized.toLowerCase())) return '';
    return normalized;
  }

  private normalizeGender(value?: string): Gender {
    const upperValue = (value || '').toUpperCase();
    if (upperValue === 'FEMALE') return 'FEMALE';
    if (upperValue === 'OTHER') return 'OTHER';
    return 'MALE';
  }

  private normalizeMaritalStatus(value?: string): MaritalStatus {
    const upperValue = (value || '').toUpperCase();
    if (upperValue === 'MARRIED') return 'MARRIED';
    if (upperValue === 'DIVORCED') return 'DIVORCED';
    if (upperValue === 'WIDOWED') return 'WIDOWED';
    return 'SINGLE';
  }
}