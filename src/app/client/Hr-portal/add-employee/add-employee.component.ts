import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { EmployeeService } from 'src/app/core/services/hr-employee/employee.service';

@Component({
  selector: 'app-add-employee',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './add-employee.component.html',
  styleUrls: ['./add-employee.component.scss']
})
export class AddEmployeeComponent {

  employeeForm!: FormGroup;
  isSubmitting = false;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private employeeService: EmployeeService
  ) {}

  ngOnInit() {
    this.initForm();
  }

  private initForm() {
    this.employeeForm = this.fb.group({

      // BASIC
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern('^[0-9]{10}$')]],

      // PROFESSIONAL
      department: ['', Validators.required],
      designation: ['', Validators.required],
      role: ['', Validators.required],
      salary: [0, Validators.required],
      joiningDate: ['', Validators.required],
      status: ['ACTIVE'],

      // IDENTITY
      panNumber: ['', [Validators.required, Validators.pattern('^[A-Z]{5}[0-9]{4}[A-Z]{1}$')]],
      aadhaarNumber: ['', [Validators.required, Validators.pattern('^[0-9]{12}$')]],

      // BANK
      bankName: ['', Validators.required],
      accountNumber: ['', Validators.required],
      ifscCode: ['', Validators.pattern('^[A-Z]{4}0[A-Z0-9]{6}$')],
      emergencyContact: ['', Validators.pattern('^[0-9]{10}$')],

      // OTHER
      experience: [0],
      qualification: [''],
      address: ['', Validators.required]
    });
  }

  // ================= SUBMIT =================

  submitForm() {

    if (this.isSubmitting) return;

    console.log("FORM:", this.employeeForm.value);

    if (this.employeeForm.invalid) {
      this.logInvalidFields();
      alert("Please fill all required fields ❌");
      return;
    }

    this.isSubmitting = true;

    this.employeeService.addEmployee(this.employeeForm.value)
      .subscribe({
        next: (res) => {
          console.log("✅ SUCCESS:", res);
          alert("Employee Added Successfully ✅");

          this.employeeForm.reset({ status: 'ACTIVE' });
          this.isSubmitting = false;

          // optional redirect
          // this.router.navigate(['/employees']);
        },
        error: (err) => {
          console.error("❌ ERROR:", err);

          // 🔥 VERY IMPORTANT DEBUG
          if (err.status === 0) {
            alert("Backend not reachable ❌");
          } else if (err.status === 401) {
            alert("Unauthorized - Token issue ❌");
          } else if (err.status === 403) {
            alert("Forbidden - Role issue ❌");
          } else if (err.status === 500) {
            alert("Server error (check backend logs) ❌");
          } else {
            alert(err.error?.message || "Something went wrong ❌");
          }

          this.isSubmitting = false;
        }
      });
  }

  // 🔍 DEBUG HELPER
  private logInvalidFields() {
    Object.keys(this.employeeForm.controls).forEach(key => {
      const control = this.employeeForm.get(key);
      if (control?.invalid) {
        console.log(`❌ ${key}`, control.errors);
      }
    });
  }
}