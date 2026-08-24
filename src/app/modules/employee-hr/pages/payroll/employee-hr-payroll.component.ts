import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { EMPTY, Subject } from 'rxjs';
import { catchError, finalize, takeUntil } from 'rxjs/operators';
import { PayrollDashboardData, PayslipRecord } from '../../models/payroll-dashboard.model';
import { PayrollService } from '../../services/payroll.service';
import { SnackbarService } from 'src/app/shared/snackbar.service';

@Component({
  selector: 'app-employee-hr-payroll',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './employee-hr-payroll.component.html',
  styleUrl: './employee-hr-payroll.component.scss',
})
export class EmployeeHrPayrollComponent implements OnInit, OnDestroy {
  private readonly destroy$ = new Subject<void>();

  dashboardData: PayrollDashboardData | null = null;

  isDashboardLoading = false;
  dashboardLoadError = '';
  isUsingPreviewData = false;

  isPrivacyModeEnabled = true;

  downloadingPayslipId: string | null = null;

  constructor(
    private readonly payrollService: PayrollService,
    private readonly snackbarService: SnackbarService
  ) {}

  ngOnInit(): void {
    this.loadPayrollDashboard();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadPayrollDashboard(): void {
    this.isDashboardLoading = true;
    this.dashboardLoadError = '';
    this.isUsingPreviewData = false;

    this.payrollService
      .getPayrollDashboard()
      .pipe(
        takeUntil(this.destroy$),
        catchError((error) => {
          console.error('Failed to load payroll dashboard', error);
          this.dashboardData = this.getFallbackDashboardData();
          this.isUsingPreviewData = true;
          this.dashboardLoadError = '';
          this.snackbarService.show('Payroll API failed. Showing preview data.');
          return EMPTY;
        }),
        finalize(() => {
          this.isDashboardLoading = false;
        })
      )
      .subscribe((response) => {
        this.dashboardData = response;
      });
  }

  togglePrivacyMode(): void {
    this.isPrivacyModeEnabled = !this.isPrivacyModeEnabled;
  }

  isPayslipDownloading(payslipId: string): boolean {
    return this.downloadingPayslipId === payslipId;
  }

  downloadPdf(payslipId: string, payslip?: PayslipRecord): void {
    if (this.isUsingPreviewData) {
      this.snackbarService.show('Download is disabled in preview mode.');
      return;
    }

    this.downloadingPayslipId = payslipId;

    this.payrollService
      .downloadPayslip(payslipId)
      .pipe(
        takeUntil(this.destroy$),
        catchError((error) => {
          console.error('Payslip download failed', error);
          this.snackbarService.show('Failed to download payslip. Please try again.');
          return EMPTY;
        }),
        finalize(() => {
          this.downloadingPayslipId = null;
        })
      )
      .subscribe((blob) => {
        if (!blob || blob.size === 0) {
          this.snackbarService.show('Payslip file is empty or unavailable.');
          return;
        }

        const fileName = this.buildPayslipFileName(payslipId, payslip);
        const blobUrl = window.URL.createObjectURL(blob);
        const anchor = document.createElement('a');

        anchor.href = blobUrl;
        anchor.download = fileName;
        anchor.rel = 'noopener';
        anchor.click();

        window.URL.revokeObjectURL(blobUrl);
      });
  }

  maskCurrency(value: number): string {
    if (!this.isPrivacyModeEnabled) {
      return this.formatCurrency(value);
    }

    return 'INR **_***';
  }

  maskAccountNumber(accountNumber: string): string {
    if (!accountNumber) {
      return '--';
    }

    if (!this.isPrivacyModeEnabled) {
      return accountNumber;
    }

    const last4 = accountNumber.slice(-4);
    return `XXXXXX${last4}`;
  }

  private formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(value);
  }

  private buildPayslipFileName(payslipId: string, payslip?: PayslipRecord): string {
    if (payslip) {
      const safeMonth = payslip.month.replace(/\s+/g, '-').toLowerCase();
      return `payslip-${safeMonth}-${payslip.year}.pdf`;
    }

    return `payslip-${payslipId}.pdf`;
  }

  private getFallbackDashboardData(): PayrollDashboardData {
    return {
      compensation: {
        annualCtc: 1260000,
        currentMonthlyGross: 105000,
        currentMonthlyNetPay: 87350,
        nextPayday: '2026-03-31',
      },
      payslips: [
        {
          id: 'preview-jan-2026',
          month: 'January',
          year: 2026,
          grossPay: 105000,
          totalDeductions: 17200,
          netPay: 87800,
          status: 'PROCESSED',
          generatedOn: '2026-01-31',
        },
        {
          id: 'preview-feb-2026',
          month: 'February',
          year: 2026,
          grossPay: 105000,
          totalDeductions: 17700,
          netPay: 87300,
          status: 'PROCESSED',
          generatedOn: '2026-02-28',
        },
        {
          id: 'preview-mar-2026',
          month: 'March',
          year: 2026,
          grossPay: 105000,
          totalDeductions: 17650,
          netPay: 87350,
          status: 'ON_HOLD',
          generatedOn: '2026-03-10',
        },
      ],
      statutoryBankDetails: {
        bankName: 'State Bank of India',
        accountNumber: '1234567890123456',
        ifsc: 'SBIN0001234',
        panNumber: 'ABCDE1234F',
        uan: '100200300400',
      },
      taxSummary: {
        taxRegime: 'NEW',
        declaredInvestments: 150000,
        estimatedTdsPerMonth: 5800,
        declarationWindowStatus: 'OPEN',
        investmentBreakup: [
          { section: '80C', amount: 100000 },
          { section: '80D', amount: 25000 },
          { section: 'NPS', amount: 25000 },
        ],
      },
    };
  }
}
