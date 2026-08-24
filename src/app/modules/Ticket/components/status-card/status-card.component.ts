import { CommonModule } from '@angular/common';
import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from "@angular/router";
import { TicketService } from 'src/app/core/services/Ticket/ticket.service';
import { TaskDetailPanelComponent } from "../task-detail-panel/task-detail-panel.component";
import { TaskResponse } from 'src/app/models/Ticket.model';

@Component({
  selector: 'app-status-card',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterModule, TaskDetailPanelComponent],
  templateUrl: './status-card.component.html',
  styleUrl: './status-card.component.scss'
})
export class StatusCardComponent implements OnInit {

  openStatus: { [key: string]: boolean } = {};
  triggerAdd: boolean = false;
  isDrawerOpen = false;
  // ---- Task Detail Panel ----
  selectedTask: TaskResponse | null = null;
  currentUserId: number = 0;
  personalTasks: any[] = [];

  // ✅ Use backend status directly (UPPERCASE)
  tasks: any = {
    COMPLETE: [],
    IN_REVIEW: [],
    IN_PROGRESS: [],
    TO_DO: []
  };

  constructor(
    private ticketService: TicketService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.currentUserId = Number(localStorage.getItem('userId') || 0);
    this.loadTasks();
  }

  @Output() taskUpdatedEvent = new EventEmitter<TaskResponse>();

  // ✅ Toggle section open/close
  toggle(status: string): void {
    this.openStatus[status] = !this.openStatus[status];
  }

  // ✅ Called from parent component
  openAddFromParent(): void {
    this.openStatus['TO_DO'] = true; // opens TODO section
  }

  // ✅ Load tasks from backend
  loadTasks(): void {
    this.ticketService.getAssignedToMeTasks().subscribe({
      next: (res: any[]) => {

        res.sort((a, b) => {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });

        this.tasks = {
          COMPLETE: [],
          IN_REVIEW: [],
          IN_PROGRESS: [],
          TO_DO: []
        };

        this.personalTasks = [];

        res.forEach(task => {

          if (task.dueDate) {
            task.dueDate = new Date(task.dueDate);
          }

          const status = task.status;

          if (task.type === 'PERSONAL') {
            this.personalTasks.push(task);
          } else if (this.tasks[status]) {
            this.tasks[status].push(task);
          }
        });

        console.log("Mapped Tasks:", this.tasks);
      },
      error: (err) => {
        console.error("Error loading tasks:", err);
      }
    });
  }

  // ✅ Navigate to Add Task page
  addTask(status?: string): void {
    this.router.navigate(
      ['/layout/ticket/raise'],
      status ? { queryParams: { status } } : {}
    );
  }

  // ---- Open panel when task is clicked ----
  openTask(task: TaskResponse) {
    this.selectedTask = task;

    let recents = JSON.parse(localStorage.getItem('recents') || '[]');

    // remove duplicate
    recents = recents.filter((r: any) => r.id !== task.id);

    // add latest on top
    recents.unshift({
      id: task.id,
      title: task.title,
      source: task.status
    });

    // limit to 10
    if (recents.length > 10) {
      recents.pop();
    }

    localStorage.setItem('recents', JSON.stringify(recents));

    console.log('RECENTS UPDATED:', recents);
  }

  // ---- Close panel ----
  closePanel() {
    this.selectedTask = null;
  }

  confirmDelete(task: any) {

    const currentUserId = Number(localStorage.getItem('userId'));
    //  Not creator → show restriction
    if (task.createdBy !== currentUserId) {
      alert(" You are not allowed to delete this task");
      return;
    }

    //  Creator → show confirm dialog
    const confirmDelete = window.confirm("Are you sure you want to delete this task?");

    if (confirmDelete) {
      this.removeTask(task);
    }
  }

  removeTask(task: any) {
    Object.keys(this.tasks).forEach((status: string) => {
      this.tasks[status] = this.tasks[status].filter(
        (t: any) => t.id !== task.id
      );
    });
    // remove from recents
    let recents = JSON.parse(localStorage.getItem('recents') || '[]');
    recents = recents.filter((r: any) => r.id !== task.id);
    localStorage.setItem('recents', JSON.stringify(recents));
    // backend delete
    this.ticketService.deleteTask(task.id).subscribe();
  }

  // ---- Update task in list when status changes in panel ----
  onTaskUpdated(updatedTask: TaskResponse) {

    Object.keys(this.tasks).forEach((status: string) => {
      this.tasks[status] = this.tasks[status].filter(
        (t: TaskResponse) => t.id !== updatedTask.id
      );
    });

    if (this.tasks[updatedTask.status]) {
      this.tasks[updatedTask.status].push(updatedTask);
    }

    this.selectedTask = updatedTask;

    // SEND TO PARENT
    this.taskUpdatedEvent.emit(updatedTask);
  }
  get completeCount(): number {
    return this.tasks.COMPLETE.length;
  }

  get reviewCount(): number {
    return this.tasks.IN_REVIEW.length;
  }

  get progressCount(): number {
    return this.tasks.IN_PROGRESS.length;
  }

  get todoCount(): number {
    return this.tasks.TO_DO.length;
  }


}