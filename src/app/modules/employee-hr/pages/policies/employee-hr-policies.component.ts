import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';
import { BehaviorSubject, Subject, combineLatest, of } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, finalize, map, startWith, takeUntil } from 'rxjs/operators';
import { GroupedPolicies, PolicyDocument } from '../../models/policy-document.model';
import { PolicyService } from '../../services/policy.service';
import { SnackbarService } from 'src/app/shared/snackbar.service';

@Component({
  selector: 'app-employee-hr-policies',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './employee-hr-policies.component.html',
  styleUrl: './employee-hr-policies.component.scss',
})
export class EmployeeHrPoliciesComponent implements OnInit, OnDestroy {
  private readonly destroy$ = new Subject<void>();
  private readonly policiesSubject = new BehaviorSubject<PolicyDocument[]>([]);

  readonly searchControl = new FormControl('', { nonNullable: true });

  readonly groupedPolicies$ = combineLatest([
    this.policiesSubject.asObservable(),
    this.searchControl.valueChanges.pipe(
      startWith(this.searchControl.value),
      debounceTime(300),
      distinctUntilChanged(),
      map((value) => value.trim().toLowerCase())
    ),
  ]).pipe(
    map(([documents, term]) => this.filterAndGroupPolicies(documents, term))
  );

  readonly hasPolicies$ = this.policiesSubject.asObservable().pipe(map((documents) => documents.length > 0));
  readonly hasFilteredResults$ = this.groupedPolicies$.pipe(map((groups) => groups.length > 0));

  isLoading = false;
  errorMessage = '';
  isUsingPreviewData = false;

  constructor(
    private readonly policyService: PolicyService,
    private readonly snackbarService: SnackbarService
  ) {}

  ngOnInit(): void {
    this.loadPolicies();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  retryLoadPolicies(): void {
    this.loadPolicies();
  }

  downloadOrViewPolicy(url: string): void {
    if (!url) {
      this.snackbarService.show('Policy URL is unavailable.');
      return;
    }

    window.open(url, '_blank', 'noopener,noreferrer');
  }

  private loadPolicies(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.isUsingPreviewData = false;

    this.policyService
      .getAllPolicies()
      .pipe(
        takeUntil(this.destroy$),
        catchError((error) => {
          console.error('Failed to load policies', error);
          this.errorMessage = '';
          this.isUsingPreviewData = true;
          this.snackbarService.show('Policies API failed. Showing preview data.');
          return of(this.getFallbackPolicies());
        }),
        finalize(() => {
          this.isLoading = false;
        })
      )
      .subscribe((documents) => {
        this.policiesSubject.next(documents ?? []);
      });
  }

  private getFallbackPolicies(): PolicyDocument[] {
    return [
      {
        id: 'POL-HR-001',
        title: 'Employee Code of Conduct',
        description: 'Expected professional behavior, ethics guidelines, and workplace conduct rules.',
        category: 'HR and Culture',
        lastUpdated: '2026-02-12',
        downloadUrl: 'https://example.com/policies/code-of-conduct.pdf',
        size: '1.2 MB',
      },
      {
        id: 'POL-HR-002',
        title: 'Leave and Attendance Policy',
        description: 'Rules for annual leave, sick leave, attendance marking, and approval matrix.',
        category: 'HR and Culture',
        lastUpdated: '2026-01-29',
        downloadUrl: 'https://example.com/policies/leave-attendance-policy.pdf',
        size: '890 KB',
      },
      {
        id: 'POL-IT-001',
        title: 'Information Security Policy',
        description: 'Security controls for passwords, data handling, endpoint usage, and incident reporting.',
        category: 'IT and Security',
        lastUpdated: '2026-02-03',
        downloadUrl: 'https://example.com/policies/information-security-policy.pdf',
        size: '2.4 MB',
      },
      {
        id: 'POL-IT-002',
        title: 'Remote Work and Device Usage',
        description: 'Guidelines for approved devices, VPN usage, and work-from-home compliance.',
        category: 'IT and Security',
        lastUpdated: '2026-01-15',
        downloadUrl: 'https://example.com/policies/remote-work-device-usage.pdf',
        size: '760 KB',
      },
      {
        id: 'POL-COMP-001',
        title: 'Anti-Harassment and POSH Policy',
        description: 'Policy framework for prevention, reporting, and resolution of harassment complaints.',
        category: 'Compliance',
        lastUpdated: '2025-12-20',
        downloadUrl: 'https://example.com/policies/posh-policy.pdf',
        size: '1.6 MB',
      },
    ];
  }

  private filterAndGroupPolicies(documents: PolicyDocument[], term: string): GroupedPolicies[] {
    const filteredDocuments = !term
      ? documents
      : documents.filter((document) => {
          const category = (document.category || '').toLowerCase();
          const title = (document.title || '').toLowerCase();
          const description = (document.description || '').toLowerCase();
          return title.includes(term) || description.includes(term) || category.includes(term);
        });

    const groupedMap = filteredDocuments.reduce((accumulator, document) => {
      const categoryName = document.category || 'Uncategorized';
      const existing = accumulator.get(categoryName);

      if (existing) {
        existing.push(document);
      } else {
        accumulator.set(categoryName, [document]);
      }

      return accumulator;
    }, new Map<string, PolicyDocument[]>());

    return Array.from(groupedMap.entries())
      .sort(([firstCategory], [secondCategory]) => firstCategory.localeCompare(secondCategory))
      .map(([categoryName, categoryDocuments]) => ({
        categoryName,
        documents: [...categoryDocuments].sort((first, second) => {
          return first.title.localeCompare(second.title);
        }),
      }));
  }
}
