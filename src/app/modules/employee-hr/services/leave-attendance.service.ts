import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, combineLatest, map } from 'rxjs';
import { EMPLOYEE_HR_ME_BASE_URL } from '../config/employee-hr-api.config';
import {
  AttendanceLogEntry,
  HolidayCalendarItem,
  LeaveAttendanceDashboardData,
  LeaveBalanceMetric,
  LeaveHistoryPage,
} from '../models/leave-attendance.model';

@Injectable({
  providedIn: 'root',
})
export class LeaveAttendanceService {
  private readonly baseUrl = `${EMPLOYEE_HR_ME_BASE_URL}/leaves`;

  constructor(private readonly http: HttpClient) {}

  getLeaveBalances(): Observable<LeaveBalanceMetric[]> {
    return this.http.get<LeaveBalanceMetric[]>(`${this.baseUrl}/balances`);
  }

  getAttendanceLogs(month?: string): Observable<AttendanceLogEntry[]> {
    const params = month ? new HttpParams().set('month', month) : undefined;
    return this.http.get<AttendanceLogEntry[]>(`${this.baseUrl}/attendance-logs`, { params });
  }

  getUpcomingHolidays(limit: number = 6): Observable<HolidayCalendarItem[]> {
    const params = new HttpParams().set('limit', limit);
    return this.http.get<HolidayCalendarItem[]>(`${this.baseUrl}/holidays/upcoming`, { params });
  }

  getLeaveHistory(page: number = 0, size: number = 10): Observable<LeaveHistoryPage> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<LeaveHistoryPage>(`${this.baseUrl}/history`, { params });
  }

  getDashboardData(month?: string, page: number = 0, size: number = 10): Observable<LeaveAttendanceDashboardData> {
    return combineLatest([
      this.getLeaveBalances(),
      this.getAttendanceLogs(month),
      this.getUpcomingHolidays(),
      this.getLeaveHistory(page, size),
    ]).pipe(
      map(([balances, attendanceLogs, holidays, leaveHistory]) => ({
        balances,
        attendanceLogs,
        holidays,
        leaveHistory,
      }))
    );
  }

  getPreviewLeaveBalances(): LeaveBalanceMetric[] {
    return [...this.mockLeaveBalances];
  }

  getPreviewAttendanceLogs(): AttendanceLogEntry[] {
    return [...this.mockAttendanceLogs];
  }

  getPreviewHolidays(limit: number = 6): HolidayCalendarItem[] {
    return this.mockHolidays.slice(0, limit);
  }

  getPreviewLeaveHistory(page: number = 0, size: number = 10): LeaveHistoryPage {
    return this.mockLeaveHistoryPage(page, size);
  }

  private get mockLeaveBalances(): LeaveBalanceMetric[] {
    return [
      { leaveType: 'SL', allocated: 12, used: 4, available: 8 },
      { leaveType: 'CL', allocated: 10, used: 3, available: 7 },
      { leaveType: 'EL', allocated: 18, used: 6, available: 12 },
    ];
  }

  private get mockAttendanceLogs(): AttendanceLogEntry[] {
    return [
      {
        date: '2026-03-01',
        punchInTime: '09:11',
        punchOutTime: '18:03',
        totalHours: '08:52',
        status: 'PRESENT',
        anomalies: ['LATE_ARRIVAL'],
      },
      {
        date: '2026-03-02',
        punchInTime: '08:56',
        punchOutTime: '18:02',
        totalHours: '09:06',
        status: 'PRESENT',
        anomalies: [],
      },
      {
        date: '2026-03-03',
        punchInTime: '09:01',
        punchOutTime: null,
        totalHours: '04:35',
        status: 'HALF_DAY',
        anomalies: ['MISSING_PUNCH_OUT'],
      },
      {
        date: '2026-03-04',
        punchInTime: null,
        punchOutTime: null,
        totalHours: '00:00',
        status: 'ABSENT',
        anomalies: ['MISSING_PUNCH_IN', 'MISSING_PUNCH_OUT'],
      },
    ];
  }

  private get mockHolidays(): HolidayCalendarItem[] {
    return [
      { date: '2026-03-14', day: 'Saturday', holidayName: 'Holi', kind: 'MANDATORY' },
      {
        date: '2026-03-30',
        day: 'Monday',
        holidayName: 'Ramzan Eid (Restricted)',
        kind: 'RESTRICTED',
      },
      {
        date: '2026-04-14',
        day: 'Tuesday',
        holidayName: 'Dr. Ambedkar Jayanti',
        kind: 'MANDATORY',
      },
    ];
  }

  private mockLeaveHistoryPage(page: number, size: number): LeaveHistoryPage {
    const allItems = [
      {
        id: 'REQ-1001',
        requestDate: '2026-02-05',
        leaveType: 'CL' as const,
        fromDate: '2026-02-20',
        toDate: '2026-02-21',
        totalDays: 2,
        reason: 'Family event',
        status: 'APPROVED' as const,
      },
      {
        id: 'REQ-1002',
        requestDate: '2026-02-15',
        leaveType: 'SL' as const,
        fromDate: '2026-02-18',
        toDate: '2026-02-18',
        totalDays: 1,
        reason: 'Flu and fever',
        status: 'APPROVED' as const,
      },
      {
        id: 'REQ-1003',
        requestDate: '2026-02-25',
        leaveType: 'EL' as const,
        fromDate: '2026-03-10',
        toDate: '2026-03-12',
        totalDays: 3,
        reason: 'Planned travel',
        status: 'PENDING' as const,
      },
      {
        id: 'REQ-1004',
        requestDate: '2026-01-12',
        leaveType: 'CL' as const,
        fromDate: '2026-01-20',
        toDate: '2026-01-20',
        totalDays: 1,
        reason: 'Personal work',
        status: 'REJECTED' as const,
      },
      {
        id: 'REQ-1005',
        requestDate: '2026-01-02',
        leaveType: 'SL' as const,
        fromDate: '2026-01-09',
        toDate: '2026-01-09',
        totalDays: 1,
        reason: 'Medical appointment',
        status: 'CANCELLED' as const,
      },
    ];

    const start = page * size;
    const items = allItems.slice(start, start + size);

    return {
      items,
      page,
      size,
      totalElements: allItems.length,
      totalPages: Math.ceil(allItems.length / size),
    };
  }
}
