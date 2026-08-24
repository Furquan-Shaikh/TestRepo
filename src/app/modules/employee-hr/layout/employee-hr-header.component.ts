import { Component, EventEmitter, Output } from '@angular/core';

@Component({
  selector: 'app-employee-hr-header',
  standalone: true,
  templateUrl: './employee-hr-header.component.html',
  styleUrls: ['./employee-hr-header.component.scss'],
})
export class EmployeeHrHeaderComponent {
  @Output() menuToggle = new EventEmitter<void>();
}
