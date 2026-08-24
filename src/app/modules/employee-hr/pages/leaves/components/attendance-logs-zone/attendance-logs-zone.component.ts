import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { AttendanceAnomaly, AttendanceLogEntry } from 'src/app/modules/employee-hr/models/leave-attendance.model';

@Component({
  selector: 'app-attendance-logs-zone',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './attendance-logs-zone.component.html',
  styleUrl: './attendance-logs-zone.component.scss',
})
export class AttendanceLogsZoneComponent {
  @Input() logs: AttendanceLogEntry[] = [];

  hasAnomaly(log: AttendanceLogEntry, type: AttendanceAnomaly): boolean {
    return log.anomalies.includes(type);
  }

  formatStatus(status: AttendanceLogEntry['status']): string {
    switch (status) {
      case 'HALF_DAY':
        return 'Half Day';
      case 'PRESENT':
        return 'Present';
      case 'ABSENT':
        return 'Absent';
      default:
        return status;
    }
  }
}
