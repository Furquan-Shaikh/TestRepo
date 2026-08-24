export type LeaveCategory = 'SL' | 'CL' | 'EL';

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'HALF_DAY';

export type AttendanceAnomaly = 'LATE_ARRIVAL' | 'MISSING_PUNCH_OUT' | 'MISSING_PUNCH_IN';

export type HolidayKind = 'MANDATORY' | 'RESTRICTED';

export type LeaveRequestStatus = 'APPROVED' | 'PENDING' | 'REJECTED' | 'CANCELLED';

export interface LeaveBalanceMetric {
  leaveType: LeaveCategory;
  allocated: number;
  used: number;
  available: number;
}

export interface AttendanceLogEntry {
  date: string;
  punchInTime: string | null;
  punchOutTime: string | null;
  totalHours: string;
  status: AttendanceStatus;
  anomalies: AttendanceAnomaly[];
}

export interface HolidayCalendarItem {
  date: string;
  day: string;
  holidayName: string;
  kind: HolidayKind;
}

export interface LeaveHistoryItem {
  id: string;
  requestDate: string;
  leaveType: LeaveCategory;
  fromDate: string;
  toDate: string;
  totalDays: number;
  reason: string;
  status: LeaveRequestStatus;
}

export interface LeaveHistoryPage {
  items: LeaveHistoryItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface LeaveAttendanceDashboardData {
  balances: LeaveBalanceMetric[];
  attendanceLogs: AttendanceLogEntry[];
  holidays: HolidayCalendarItem[];
  leaveHistory: LeaveHistoryPage;
}
