import { CommonModule } from '@angular/common';
import {
  Component,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import {
  UserAddressResponse,
  UserCareerResponse,
  UserEducationResponse,
  UserEmergencyResponse,
  UserPersonalResponse,
  UserProfileResponse,
} from '../../models/user-profile-api.model';

import { UserProfileService } from '../../services/user-profile.service';

@Component({
  selector: 'app-user-details',
  standalone: true,
  imports: [CommonModule, MatSnackBarModule],
  templateUrl: './user-details.component.html',
  styleUrl: './user-details.component.scss',
})
export class UserDetailsComponent implements OnInit {

  isLoading = true;
  readonly loadErrors: string[] = [];

  profile: UserProfileResponse | null = null;
  personal: UserPersonalResponse | null = null;
  education: UserEducationResponse[] = [];
  career: UserCareerResponse | null = null;
  address: UserAddressResponse | null = null;
  emergency: UserEmergencyResponse[] = [];

  constructor(
    private userProfileService: UserProfileService,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    // 🔥 FIX: delay execution to avoid NG0100
    setTimeout(() => {
      this.loadUserDetails();
    });
  }

  loadUserDetails(): void {
    this.isLoading = true;
    this.loadErrors.length = 0;

    forkJoin({
      profile: this.userProfileService.getMyProfile().pipe(
        catchError(err => this.handleLoadError('profile', err, null))
      ),
      personal: this.userProfileService.getMyPersonal().pipe(
        catchError(err => this.handleLoadError('personal', err, null))
      ),
      education: this.userProfileService.getMyEducation().pipe(
        catchError(err => this.handleLoadError('education', err, []))
      ),
      career: this.userProfileService.getMyCareer().pipe(
        catchError(err => this.handleLoadError('career', err, null))
      ),
      address: this.userProfileService.getMyAddress().pipe(
        catchError(err => this.handleLoadError('address', err, null))
      ),
      emergency: this.userProfileService.getMyEmergency().pipe(
        catchError(err => this.handleLoadError('emergency', err, []))
      ),
    }).subscribe({
      next: (res) => {

        console.log("🔥 FULL API RESPONSE:", res);

        const aggregate = res.profile as any;
        const aggregatePersonal = aggregate?.personal ?? null;
        const aggregateAddress = aggregate?.address ?? null;
        const aggregateCareer = aggregate?.career ?? null;
        const aggregateEducation = aggregate?.education ?? null;
        const aggregateEmergency = aggregate?.emergency ?? null;

        this.personal = this.pickFirstDefined<UserPersonalResponse>(
          aggregatePersonal,
          res.personal
        );

        this.profile = {
          firstName: this.personal?.firstName ?? aggregate?.firstName ?? '',
          lastName: this.personal?.lastName ?? aggregate?.lastName ?? '',
          fullName: aggregate?.fullName || `${this.personal?.firstName || ''} ${this.personal?.lastName || ''}`.trim(),
          designation: this.personal?.designation ?? aggregate?.designation ?? '',
          employeeId: aggregate?.employeeId ?? '',
          email: this.personal?.email ?? aggregate?.email ?? '',
        };

        this.address = this.pickFirstDefined<UserAddressResponse>(
          this.normalizeSingleResponse<UserAddressResponse>(aggregateAddress),
          this.normalizeSingleResponse<UserAddressResponse>(res.address)
        );

        this.career = this.pickFirstDefined<UserCareerResponse>(
          this.normalizeSingleResponse<UserCareerResponse>(aggregateCareer),
          this.normalizeSingleResponse<UserCareerResponse>(res.career)
        );

        this.education = this.normalizeListResponse<UserEducationResponse>(
          aggregateEducation ?? res.education
        );

        this.emergency = this.normalizeListResponse<UserEmergencyResponse>(
          aggregateEmergency ?? res.emergency
        );

        this.isLoading = false;

        // 🔥 FORCE UI UPDATE
        this.cdr.detectChanges();

        if (this.loadErrors.length) {
          this.snackBar.open(
            `Some sections failed: ${this.loadErrors.join(', ')}`,
            'Close',
            { duration: 4000 }
          );
        }
      },
      error: () => {
        this.isLoading = false;
        this.snackBar.open('Failed to load user details.', 'Close', {
          duration: 3000,
        });
      }
    });
  }

  get primaryEducation(): UserEducationResponse | null {
    return this.education?.length ? this.education[0] : null;
  }

  get primaryEmergencyContact(): UserEmergencyResponse | null {
    return this.emergency?.length ? this.emergency[0] : null;
  }

  get hasAnyData(): boolean {
    return !!(
      this.profile ||
      this.personal ||
      this.address ||
      this.career ||
      this.education.length ||
      this.emergency.length
    );
  }

  private normalizeSingleResponse<T>(response: T | T[] | null | undefined): T | null {
    if (!response) {
      return null;
    }

    return Array.isArray(response) ? (response[0] ?? null) : response;
  }

  private normalizeListResponse<T>(response: T | T[] | null | undefined): T[] {
    if (!response) {
      return [];
    }

    return Array.isArray(response) ? response : [response];
  }

  private pickFirstDefined<T>(...values: Array<T | null | undefined>): T | null {
    return values.find((value) => value !== null && value !== undefined) ?? null;
  }

  private handleLoadError<T>(section: string, error: unknown, fallback: T) {
    console.error(`❌ ${section} error`, error);

    this.loadErrors.push(section);
    return of(fallback);
  }
}
