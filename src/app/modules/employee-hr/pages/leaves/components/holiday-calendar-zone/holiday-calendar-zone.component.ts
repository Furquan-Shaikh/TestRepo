import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { HolidayCalendarItem } from 'src/app/modules/employee-hr/models/leave-attendance.model';

@Component({
  selector: 'app-holiday-calendar-zone',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './holiday-calendar-zone.component.html',
  styleUrl: './holiday-calendar-zone.component.scss',
})
export class HolidayCalendarZoneComponent implements OnChanges {
  @Input() holidays: HolidayCalendarItem[] = [];

  sortedHolidays: HolidayCalendarItem[] = [];
  nextHolidayIndex = -1;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['holidays']) {
      this.rebuildHolidayView();
    }
  }

  isNextHoliday(index: number): boolean {
    return index === this.nextHolidayIndex;
  }

  private rebuildHolidayView(): void {
    this.sortedHolidays = [...this.holidays].sort((a, b) => {
      return new Date(a.date).getTime() - new Date(b.date).getTime();
    });

    const now = new Date();
    now.setHours(0, 0, 0, 0);

    this.nextHolidayIndex = this.sortedHolidays.findIndex((holiday) => {
      const holidayDate = new Date(holiday.date);
      holidayDate.setHours(0, 0, 0, 0);
      return holidayDate.getTime() >= now.getTime();
    });

    if (this.nextHolidayIndex < 0 && this.sortedHolidays.length > 0) {
      this.nextHolidayIndex = 0;
    }
  }
}
