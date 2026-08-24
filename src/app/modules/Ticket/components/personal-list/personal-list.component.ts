import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TicketService } from 'src/app/core/services/Ticket/ticket.service';
import { Router } from '@angular/router';
import { UserService } from 'src/app/core/services/userservice/user.service';
import { AuthService } from 'src/app/core/services/authservice/auth.service';
import { FormsModule } from '@angular/forms';
import { TaskResponse } from 'src/app/models/Ticket.model';
import { TaskDetailPanelComponent } from "../task-detail-panel/task-detail-panel.component";

@Component({
  selector: 'app-personal-list',
  standalone: true,
  imports: [CommonModule, FormsModule, TaskDetailPanelComponent],
  templateUrl: './personal-list.component.html',
  styleUrl: './personal-list.component.scss'
})
export class PersonalListComponent implements OnInit {

  usersList: any[] = [];
  personalTasks: any[] = [];
  currentUserId: number = 0;
  usersMap: any = {};
  selectedTask: TaskResponse | null = null;

  constructor(
    private ticketService: TicketService,
    private router: Router,
    private userService: UserService,
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    const userId = this.authService.getUserId();
    this.currentUserId = Number(userId);

    if (!this.currentUserId || isNaN(this.currentUserId)) {
      console.error('Invalid user ID:', userId);
    }

    this.loadUsers();
    this.loadTasks();
  }

  // ================= USERS =================
  loadUsers(): void {
    this.userService.getAllUsers().subscribe({
      next: (res: any) => {
        this.usersList = Array.isArray(res) ? res : (res.data || []);

        this.usersMap = {};
        this.usersList.forEach((u: any) => {
          this.usersMap[u.id] = `${u.firstName || ''} ${u.lastName || ''}`;
        });
      },
      error: (err) => {
        console.error('Error loading users:', err);
      }
    });
  }

  // ================= LOAD PERSONAL TASKS =================
  loadTasks(): void {
    this.ticketService.getRootTasks().subscribe({
      next: (res: any[]) => {

        res.sort((a, b) => {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });

        this.personalTasks = [];

        res.forEach(task => {

          const assignedTo = task.assignedTo ? Number(task.assignedTo) : null;
          const dueDate = task.dueDate;
          const createdAt = task.createdAt;

          // ONLY PERSONAL TASKS FOR CURRENT USER
          if (
            task.type === 'PERSONAL' &&
            Number(task.createdBy) === this.currentUserId
          ) {
            this.personalTasks.push({
              ...task,
              assigneeName: 'Me',
              dueDate: dueDate ? new Date(dueDate) : null,
              createdAt: createdAt,
              selectedUserId: assignedTo
            });
          }
        });

        console.log('FINAL PERSONAL LIST:', this.personalTasks);
      },
      error: (err) => {
        console.error('Error loading personal tasks:', err);
      }
    });
  }

  // ================= ASSIGN =================
  assignTasks(taskId: number, userId: any): void {

    if (!userId) return;

    this.ticketService.assignTask(taskId, Number(userId)).subscribe({
      next: () => {
        console.log('Assigned successfully');
      },
      error: (err: any) => {
        console.error('Assign failed', err);
      }
    });
  }

  addTask(status?: string): void {
    this.router.navigate(
      ['/layout/ticket/raise'],
      { queryParams: { type: 'PERSONAL' } }
    );
  }

  openTask(task: TaskResponse) {
    this.selectedTask = task;

    let recents = JSON.parse(localStorage.getItem('recents') || '[]');

    recents = recents.filter((r: any) => r.id !== task.id);

    recents.unshift({
      id: task.id,
      title: task.title,
      source: task.status || 'PERSONAL'
    });

    if (recents.length > 10) {
      recents.pop();
    }

    localStorage.setItem('recents', JSON.stringify(recents));
  }

  closePanel() {
    this.selectedTask = null;
  }

  hasSelectedTasks(): boolean {
    return this.personalTasks.some(t => t.selected);
  }

  confirmDelete(task: any) {
    const confirmDelete = window.confirm('Are you sure you want to delete this task?');

    if (confirmDelete) {
      this.removeTask(task);
    }
  }

  removeTask(task: any) {
    this.personalTasks = this.personalTasks.filter(t => t.id !== task.id);
    //  remove from recents
    let recents = JSON.parse(localStorage.getItem('recents') || '[]');
    recents = recents.filter((r: any) => r.id !== task.id);
    localStorage.setItem('recents', JSON.stringify(recents));
    // backend delete
    this.ticketService.deleteTask(task.id).subscribe();
  }

  onTaskUpdated(updatedTask: TaskResponse) {

    this.personalTasks = this.personalTasks.filter(
      (t: TaskResponse) => t.id !== updatedTask.id
    );

    // Re-add only if PERSONAL
    if (
      updatedTask.type === 'PERSONAL' &&
      Number(updatedTask.assignedTo) === this.currentUserId
    ) {
      this.personalTasks.push(updatedTask);
    }

    this.selectedTask = updatedTask;
  }
}