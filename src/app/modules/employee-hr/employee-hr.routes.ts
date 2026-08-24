import { Routes } from '@angular/router';
import { EmployeeHrMainContainerComponent } from './layout/employee-hr-main-container.component';
import { EmployeeHrHomeComponent } from './pages/home/employee-hr-home.component';
import { EmployeeHrProfileComponent } from './pages/profile/employee-hr-profile.component';
import { EmployeeHrLeavesComponent } from './pages/leaves/employee-hr-leaves.component';
import { EmployeeHrPayrollComponent } from './pages/payroll/employee-hr-payroll.component';
import { EmployeeHrPoliciesComponent } from './pages/policies/employee-hr-policies.component';
import { EmployeeHrHelpdeskComponent } from './pages/helpdesk/employee-hr-helpdesk.component';
import { AddUserProfileComponent } from './pages/add-user-profile/add-user-profile.component';
import { UserDetailsComponent } from './pages/user-details/user-details.component';
import { OnboardingComponent } from './pages/onboarding/onboarding.component';
import { BasicInformationComponent } from './pages/onboarding/basic-information/basic-information.component';

export const EMPLOYEE_HR_ROUTES: Routes = [
  {
    path: '',
    component: EmployeeHrMainContainerComponent,
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      {
        path: 'home',
        component: EmployeeHrHomeComponent,
        data: { animation: 'home' },
      },
      {
        path: 'profile',
        component: EmployeeHrProfileComponent,
        data: { animation: 'profile' },
      },
      {
    path: 'onboarding',
    component: OnboardingComponent,
    data: { animation: 'onboarding' },
  },
  {
  path: 'basic-information',
  component: BasicInformationComponent,
  data: { animation: 'basic-information' },
},

      {
        path: 'add-user-profile',
        component: AddUserProfileComponent,
        data: { animation: 'add-user-profile' },
      },
      {
        path: 'user-details',
        component: UserDetailsComponent,
        data: { animation: 'user-details' },
      },
      {
        path: 'leaves',
        component: EmployeeHrLeavesComponent,
        data: { animation: 'leaves' },
      },
      {
        path: 'payroll',
        component: EmployeeHrPayrollComponent,
        data: { animation: 'payroll' },
      },
      {
        path: 'policies',
        component: EmployeeHrPoliciesComponent,
        data: { animation: 'policies' },
      },
      {
        path: 'helpdesk',
        component: EmployeeHrHelpdeskComponent,
        data: { animation: 'helpdesk' },
      },
    ],
  },
];
