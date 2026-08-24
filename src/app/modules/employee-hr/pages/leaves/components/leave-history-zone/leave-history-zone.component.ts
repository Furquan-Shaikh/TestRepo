import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { LeaveHistoryPage, LeaveRequestStatus } from 'src/app/modules/employee-hr/models/leave-attendance.model';

@Component({
  selector: 'app-leave-history-zone',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './leave-history-zone.component.html',
  styleUrl: './leave-history-zone.component.scss',
})
export class LeaveHistoryZoneComponent {
  @Input() historyPage: LeaveHistoryPage = {
    items: [],
    page: 0,
    size: 10,
    totalElements: 0,
    totalPages: 0,
  };

  @Output() pageChange = new EventEmitter<number>();

  emitPreviousPage(): void {
    if (this.historyPage.page > 0) {
      this.pageChange.emit(this.historyPage.page - 1);
    }
  }

  emitNextPage(): void {
    if (this.historyPage.page < this.historyPage.totalPages - 1) {
      this.pageChange.emit(this.historyPage.page + 1);
    }
  }

  statusBadgeClass(status: LeaveRequestStatus): string {
    switch (status) {
      case 'APPROVED':
        return 'badge-approved';
      case 'PENDING':
        return 'badge-pending';
      case 'REJECTED':
        return 'badge-rejected';
      case 'CANCELLED':
        return 'badge-cancelled';
      default:
        return '';
    }
  }
}
