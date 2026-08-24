import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { HrPortalService, LeaveAndAttendanceDto } from '../../services/hr-portal.service';

@Component({
  selector: 'app-employee-hr-home',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './employee-hr-home.component.html',
  styleUrl: './employee-hr-home.component.scss',
})
export class EmployeeHrHomeComponent implements OnInit {
  employeeName = '-';
  designation = '-';
  employeeId = '-';
  availableLeaves = 0;
  presentDays = 0;
  wfhDays = 0;
  onTimePercentage = 0;
  isLoading = false;
  isUsingPreviewData = false;

  constructor(private readonly hrPortalService: HrPortalService) {}

  ngOnInit(): void {
    this.loadHighlights();
  }

  retryLoadHighlights(): void {
    this.loadHighlights();
  }

  private loadHighlights(): void {
    this.isLoading = true;
    this.isUsingPreviewData = false;

    this.hrPortalService.getMyProfile().subscribe({
      next: (profile) => {
        this.employeeName = profile.fullName || '-';
        this.designation = profile.designation || '-';
        this.employeeId = profile.employeeId || '-';
      },
      error: () => {
        this.applyFallbackHighlights();
      },
    });

    this.hrPortalService.getLeaveAndAttendance().subscribe({
      next: (summary: LeaveAndAttendanceDto) => {
        this.availableLeaves = summary.leaveBalances.reduce(
          (total, leave) => total + (leave.available || 0),
          0
        );
        this.presentDays = summary.attendance.presentDays || 0;
        this.wfhDays = summary.attendance.wfhDays || 0;
        this.onTimePercentage = summary.attendance.onTimePercentage || 0;
        this.isLoading = false;
      },
      error: () => {
        this.applyFallbackHighlights();
        this.isLoading = false;
      },
    });
  }

  private applyFallbackHighlights(): void {
    this.isUsingPreviewData = true;
    this.employeeName = 'Preview Employee';
    this.designation = 'Software Engineer';
    this.employeeId = 'EMP-PRV-1001';
    this.availableLeaves = 14;
    this.presentDays = 18;
    this.wfhDays = 5;
    this.onTimePercentage = 94;
  }
}
