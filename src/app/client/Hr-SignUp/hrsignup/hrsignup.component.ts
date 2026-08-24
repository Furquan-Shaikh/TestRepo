import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HrService } from 'src/app/core/services/hr/hrservice.service';


@Component({
  selector: 'app-hrsignup',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './hrsignup.component.html',
  styleUrls: ['./hrsignup.component.scss']
})
export class HrsignupComponent implements OnInit {

  hrForm!: FormGroup;
  message: string | null = null;
  isSuccess: boolean = false;
  isLoading: boolean = false;

  constructor(
    private fb: FormBuilder,
    private hrService: HrService
  ) {}

  ngOnInit(): void {
    this.hrForm = this.fb.group({
      fullName: ['', Validators.required],
      clientCode: ['', [Validators.required, Validators.pattern('^[0-9]{6}$')]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

onSubmit(): void {

  if (this.hrForm.invalid) {
    this.hrForm.markAllAsTouched();
    return;
  }

  this.isLoading = true;
  this.message = null;

  const payload = {
    fullName: this.hrForm.value.fullName?.trim(),
    email: this.hrForm.value.email?.trim(),
    password: this.hrForm.value.password,
    clientCode: this.hrForm.value.clientCode?.trim(),
  };

  this.hrService.signup(payload).subscribe({

    next: (res: any) => {
      this.isLoading = false;
      this.message = res.message;
      this.isSuccess = res.success;

      if (res.success) {
        this.hrForm.reset();

        // Auto hide message after 3 seconds
        setTimeout(() => {
          this.message = null;
        }, 3000);
      }
    },

    error: (err: any) => {
      this.isLoading = false;
      this.message = err.error?.message || 
                     'Unable to complete registration. Please try again.';
      this.isSuccess = false;

      // Auto hide error after 4 seconds
      setTimeout(() => {
        this.message = null;
      }, 4000);
    }

  });

}

  closePopup() {
    this.message = null;
  }

}


