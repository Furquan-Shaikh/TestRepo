import { Component, OnInit, OnDestroy } from '@angular/core';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { DashboardService } from '../../../core/services/DashBoard/dashboard.service';
import { Chart, registerables } from 'chart.js';
import { filter, Subscription } from 'rxjs';

@Component({
  selector: 'app-hrportal',
  standalone: true,
  imports: [
    RouterModule,
    CommonModule,
    HttpClientModule
  ],
  templateUrl: './hrportal.component.html',
  styleUrls: ['./hrportal.component.scss']
})
export class HrportalComponent implements OnInit, OnDestroy {

  totalEmployees = 0;
  activeEmployees = 0;
  inactiveEmployees = 0;
  departmentCount = 0;

  departmentChart?: Chart;
  employeeChart?: Chart;

  routerSubscription?: Subscription;

  constructor(
    public router: Router,
    private dashboardService: DashboardService
  ) {
    Chart.register(...registerables);
  }

  ngOnInit(): void {
    this.loadDashboard();

    // 🔥 Listen to route changes
    this.routerSubscription = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        if (this.router.url === '/hr-portal') {
          this.loadDashboard();
        }
      });
  }

  ngOnDestroy(): void {
    this.routerSubscription?.unsubscribe();

    // destroy charts when leaving
    this.departmentChart?.destroy();
    this.employeeChart?.destroy();
  }

  loadDashboard() {
    this.dashboardService.getSummary().subscribe(res => {

      this.totalEmployees = res.totalEmployees;
      this.activeEmployees = res.activeEmployees;
      this.inactiveEmployees = res.inactiveEmployees;
      this.departmentCount = res.departmentStats.length;

      // Wait for DOM render
      setTimeout(() => {
        this.createDepartmentChart(res.departmentStats);
        this.createEmployeeChart();
      }, 50);
    });
  }

  createDepartmentChart(departmentStats: any[]) {

    const canvas = document.getElementById('departmentChart') as HTMLCanvasElement;
    if (!canvas) return;

    this.departmentChart?.destroy();

    this.departmentChart = new Chart(canvas, {
      type: 'pie',
      data: {
        labels: departmentStats.map(d => d.department),
        datasets: [{
          data: departmentStats.map(d => d.count),
          backgroundColor: ['#4CAF50', '#2196F3', '#FF9800']
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom'
          }
        }
      }
    } as any);
  }

  createEmployeeChart() {

    const canvas = document.getElementById('employeeChart') as HTMLCanvasElement;
    if (!canvas) return;

    this.employeeChart?.destroy();

    this.employeeChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: ['Active', 'Inactive'],
        datasets: [{
          data: [this.activeEmployees, this.inactiveEmployees],
          backgroundColor: ['#4CAF50', '#F44336'],
          barThickness: 35
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        }
      }
    } as any);
  }

  isChildRouteActive(): boolean {
    return this.router.url.includes('add-employee') ||
           this.router.url.includes('view-employees');
  }
}