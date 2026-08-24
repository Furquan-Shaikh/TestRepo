import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { TicketService } from 'src/app/core/services/Ticket/ticket.service';
import { TaskResponse } from 'src/app/models/Ticket.model';
import { TaskDetailPanelComponent } from 'src/app/modules/Ticket/components/task-detail-panel/task-detail-panel.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, TaskDetailPanelComponent],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {

  activeMenu = 'Tasks';
  activeTab = 'Scrum Updates';

  menuItems = ['Home', 'Tasks', 'Team', 'Help', 'Notifications'];
  tabs = ['Scrum Updates', 'Sheets', 'Project Details'];

  columns = ['TO_DO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETE'];

  tasks: TaskResponse[] = [];

  viewMode: 'list' | 'board' = 'list';

  // ---- Task Detail Panel ----
  selectedTask: TaskResponse | null = null;

  constructor(
    private ticketService: TicketService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadTasks();
  }

  addTask(status?: string) {
    this.router.navigate(
      ['/layout/ticket/raise'],
      status ? { queryParams: { status } } : {}
    );
  }

  loadTasks() {
    this.ticketService.getRootTasks().subscribe({
      next: (data: TaskResponse[]) => this.tasks = data,
      error: (err) => console.error('Error loading tasks', err)
    });
  }

  getTasks(status: string) {
    return this.tasks.filter(task => task.status === status);
  }

  // ---- Open panel when task is clicked ----
  openTask(task: TaskResponse) {
    this.selectedTask = task;
  }

  // ---- Close panel ----
  closePanel() {
    this.selectedTask = null;
  }

  // ---- Update task in list when status changes in panel ----
  onTaskUpdated(updatedTask: TaskResponse) {
    const idx = this.tasks.findIndex(t => t.id === updatedTask.id);
    if (idx !== -1) {
      this.tasks[idx] = updatedTask;
      this.tasks = [...this.tasks]; // trigger CD
    }
    this.selectedTask = updatedTask;
  }

  setActiveMenu(menu: string) {
    this.activeMenu = menu;
  }

  setActiveTab(tab: string) {
    this.activeTab = tab;
  }
}