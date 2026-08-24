import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { EMPLOYEE_HR_ME_BASE_URL } from '../config/employee-hr-api.config';
import { PolicyDocument } from '../models/policy-document.model';

@Injectable({
  providedIn: 'root',
})
export class PolicyService {
  private readonly policyBaseUrl = `${EMPLOYEE_HR_ME_BASE_URL}/policies`;

  constructor(private readonly http: HttpClient) {}

  getAllPolicies(): Observable<PolicyDocument[]> {
    return this.http.get<PolicyDocument[]>(this.policyBaseUrl);
  }
}
