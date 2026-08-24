import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { EMPLOYEE_HR_ME_BASE_URL } from '../config/employee-hr-api.config';
import { PayrollDashboardData } from '../models/payroll-dashboard.model';

@Injectable({
  providedIn: 'root',
})
export class PayrollService {
  private readonly payrollBaseUrl = `${EMPLOYEE_HR_ME_BASE_URL}/payroll`;

  constructor(private readonly http: HttpClient) {}

  getPayrollDashboard(): Observable<PayrollDashboardData> {
    return this.http.get<PayrollDashboardData>(`${this.payrollBaseUrl}/dashboard`);
  }

  downloadPayslip(payslipId: string): Observable<Blob> {
    return this.http.get(`${this.payrollBaseUrl}/payslips/${encodeURIComponent(payslipId)}/download`, {
      responseType: 'blob',
    });
  }
}
