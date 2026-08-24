import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { LeaveBalanceMetric } from 'src/app/modules/employee-hr/models/leave-attendance.model';

@Component({
  selector: 'app-leave-balance-zone',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './leave-balance-zone.component.html',
  styleUrl: './leave-balance-zone.component.scss',
})
export class LeaveBalanceZoneComponent {
  @Input() balances: LeaveBalanceMetric[] = [];

  getConsumedPercent(balance: LeaveBalanceMetric): number {
    if (balance.allocated <= 0) {
      return 0;
    }

    return Math.min(100, Math.round((balance.used / balance.allocated) * 100));
  }

  getRingGradient(balance: LeaveBalanceMetric): string {
    const consumedPercent = this.getConsumedPercent(balance);
    return `conic-gradient(#2f7de1 ${consumedPercent}%, #dfe8f5 ${consumedPercent}% 100%)`;
  }
}
