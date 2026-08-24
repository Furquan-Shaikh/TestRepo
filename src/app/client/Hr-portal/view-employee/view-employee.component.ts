import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { EmployeeService } from 'src/app/core/services/hr-employee/employee.service';

@Component({
  selector: 'app-view-employee',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './view-employee.component.html',
  styleUrls: ['./view-employee.component.scss']
})
export class ViewEmployeeComponent implements OnInit {

  employees: any[] = [];
  loading = false;

  constructor(private employeeService: EmployeeService) {}

  ngOnInit(): void {
    this.fetchEmployees();
  }

  fetchEmployees() {
    this.loading = true;

    this.employeeService.getAllEmployees().subscribe({
      next: (data: any) => {
        console.log("Employees:", data);
        this.employees = data;
        this.loading = false;
      },
      error: (err) => {
        console.error("Error fetching employees", err);
        this.loading = false;
        alert("Failed to fetch employees ❌");
      }
    });

  }
  deleteEmployee(id: number) {

  if (!confirm("Are you sure you want to delete this employee?")) {
    return;
  }

  this.employeeService.deleteEmployee(id).subscribe({
    next: (response: any) => {

      console.log("Delete response:", response);

      alert("Employee Deleted Successfully ✅");

      // Remove immediately from UI
      this.employees = this.employees.filter(emp => emp.id !== id);
    },
    error: (err) => {
      console.error("Delete error:", err);
      alert("Delete Failed ❌");
    }
  });
}

}


