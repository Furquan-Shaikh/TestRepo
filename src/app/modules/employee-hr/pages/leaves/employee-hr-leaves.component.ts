import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { BehaviorSubject, combineLatest, map, of, shareReplay, startWith, switchMap } from 'rxjs';
import { catchError } from 'rxjs/operators';
import {
  AttendanceLogEntry,
  HolidayCalendarItem,
  LeaveBalanceMetric,
  LeaveHistoryPage,
} from '../../models/leave-attendance.model';
import { AttendanceLogsZoneComponent } from './components/attendance-logs-zone/attendance-logs-zone.component';
import { HolidayCalendarZoneComponent } from './components/holiday-calendar-zone/holiday-calendar-zone.component';
import { LeaveHistoryZoneComponent } from './components/leave-history-zone/leave-history-zone.component';
import { LeaveBalanceZoneComponent } from './components/leave-balance-zone/leave-balance-zone.component';
import { LeaveAttendanceService } from '../../services/leave-attendance.service';

@Component({
  selector: 'app-employee-hr-leaves',
  standalone: true,
  imports: [
    CommonModule,
    LeaveBalanceZoneComponent,
    AttendanceLogsZoneComponent,
    HolidayCalendarZoneComponent,
    LeaveHistoryZoneComponent,
  ],
  templateUrl: './employee-hr-leaves.component.html',
  styleUrl: './employee-hr-leaves.component.scss',
})
export class EmployeeHrLeavesComponent {
  private readonly refreshSubject = new BehaviorSubject<number>(0);
  private readonly paginationSubject = new BehaviorSubject<{ page: number; size: number }>({
    page: 0,
    size: 10,
  });
  private hasShownPreviewNotice = false;

  readonly isUsingPreviewData$ = new BehaviorSubject<boolean>(false);
  readonly refresh$ = this.refreshSubject.asObservable();
  readonly pagination$ = this.paginationSubject.asObservable();
  readonly month = this.getCurrentYearMonth();

  readonly balances$ = this.refresh$.pipe(
    switchMap(() =>
      this.leaveAttendanceService.getLeaveBalances().pipe(
        catchError(() => {
          this.enablePreviewMode();
          return of(this.leaveAttendanceService.getPreviewLeaveBalances());
        })
      )
    ),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  readonly attendanceLogs$ = this.refresh$.pipe(
    switchMap(() =>
      this.leaveAttendanceService.getAttendanceLogs(this.month).pipe(
        catchError(() => {
          this.enablePreviewMode();
          return of(this.leaveAttendanceService.getPreviewAttendanceLogs());
        })
      )
    ),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  readonly holidays$ = this.refresh$.pipe(
    switchMap(() =>
      this.leaveAttendanceService.getUpcomingHolidays(8).pipe(
        catchError(() => {
          this.enablePreviewMode();
          return of(this.leaveAttendanceService.getPreviewHolidays(8));
        })
      )
    ),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  readonly leaveHistory$ = combineLatest([this.pagination$, this.refresh$]).pipe(
    switchMap(([{ page, size }]) =>
      this.leaveAttendanceService.getLeaveHistory(page, size).pipe(
        catchError(() => {
          this.enablePreviewMode();
          return of(this.leaveAttendanceService.getPreviewLeaveHistory(page, size));
        })
      )
    ),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  readonly loading$ = combineLatest([
    this.balances$.pipe(map(() => false), startWith(true)),
    this.attendanceLogs$.pipe(map(() => false), startWith(true)),
    this.holidays$.pipe(map(() => false), startWith(true)),
    this.leaveHistory$.pipe(map(() => false), startWith(true)),
  ]).pipe(
    map((flags) => flags.some((isLoading) => isLoading)),
    startWith(true)
  );

  readonly viewModel$ = combineLatest([
    this.balances$,
    this.attendanceLogs$,
    this.holidays$,
    this.leaveHistory$,
  ]).pipe(
    map(([balances, attendanceLogs, holidays, leaveHistory]) => ({
      balances,
      attendanceLogs,
      holidays,
      leaveHistory,
    })),
    startWith({
      balances: [] as LeaveBalanceMetric[],
      attendanceLogs: [] as AttendanceLogEntry[],
      holidays: [] as HolidayCalendarItem[],
      leaveHistory: {
        items: [],
        page: 0,
        size: 10,
        totalElements: 0,
        totalPages: 0,
      } as LeaveHistoryPage,
    }),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  constructor(private readonly leaveAttendanceService: LeaveAttendanceService) {}

  onPageChange(page: number): void {
    const current = this.paginationSubject.value;
    this.paginationSubject.next({ page, size: current.size });
  }

  retryLoadDashboard(): void {
    this.hasShownPreviewNotice = false;
    this.isUsingPreviewData$.next(false);
    this.refreshSubject.next(this.refreshSubject.value + 1);
  }

  private enablePreviewMode(): void {
    this.isUsingPreviewData$.next(true);

    if (!this.hasShownPreviewNotice) {
      this.hasShownPreviewNotice = true;
    }
  }

  private getCurrentYearMonth(): string {
    const date = new Date();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${date.getFullYear()}-${month}`;
  }
}
