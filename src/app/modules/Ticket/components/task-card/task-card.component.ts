import { Component, ViewChild } from '@angular/core';
import { UserService } from 'src/app/core/services/userservice/user.service';
import { StatusCardComponent } from "../status-card/status-card.component";
import { PersonalListComponent } from "../personal-list/personal-list.component";
import { CommonModule } from '@angular/common';
import { TaskDetailPanelComponent } from "../task-detail-panel/task-detail-panel.component";
import { TaskResponse } from 'src/app/models/Ticket.model';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TicketService } from 'src/app/core/services/Ticket/ticket.service';

@Component({
  selector: 'app-task-card',
  standalone: true,
  imports: [StatusCardComponent, FormsModule, RouterModule, PersonalListComponent, CommonModule, TaskDetailPanelComponent],
  templateUrl: './task-card.component.html',
  styleUrl: './task-card.component.scss'
})
export class TaskCardComponent {
  greeting: string = '';
  userData: any = null;
  isLoading: boolean = true;
  isAssignedExpanded = false;
  isPersonalExpanded = false;
  isRecentsExpanded = false;
  selectedTask: TaskResponse | null = null;
  recents: any[] = [];

  tasks: any = {
    COMPLETE: [],
    IN_REVIEW: [],
    IN_PROGRESS: [],
    TO_DO: []
  };
  constructor(
    private userService: UserService,
    private ticketService: TicketService
  ) { }

  ngOnInit() {
    this.updateGreeting();

    setInterval(() => {
      this.updateGreeting();
    }, 60000); // every 1 min

    this.loadUserProfile();
    this.loadRecents();
  }

  @ViewChild(StatusCardComponent) statusCard!: StatusCardComponent;

  openAddTask() {
    this.statusCard.openAddFromParent();
  }

  openRecent(item: any) {
    this.selectedTask = null;
    this.ticketService.getTaskById(item.id).subscribe({
      next: (task) => {
        setTimeout(() => {
          this.selectedTask = task;
        });
      },
      error: () => {
        let recents = JSON.parse(localStorage.getItem('recents') || '[]');
        recents = recents.filter((r: any) => r.id !== item.id);
        localStorage.setItem('recents', JSON.stringify(recents));
        this.recents = recents;
      }
    });

  }

  updateGreeting() {
    const hour = new Date().getHours();

    if (hour < 12) {
      this.greeting = 'Good morning';
    } else if (hour < 17) {
      this.greeting = 'Good afternoon';
    } else {
      this.greeting = 'Good evening';
    }
  }

  loadUserProfile() {
    this.userService.getUserProfile().subscribe(
      (data) => {
        if (data) {
          this.userData = data;
        }
        this.isLoading = false;
      },
      (error) => {
        console.error('Error loading profile data', error);
        this.isLoading = false;
      }
    );
  }

  //  Load recents
  loadRecents() {
    let recents = JSON.parse(localStorage.getItem('recents') || '[]');
    this.ticketService.getRootTasks().subscribe({
      next: (tasks: any[]) => {
        const validIds = new Set(tasks.map((t: any) => t.id));
        recents = recents.filter((r: any) => validIds.has(r.id));
        localStorage.setItem('recents', JSON.stringify(recents));
        this.recents = recents;
      },
      error: (err) => {
        console.error('Error loading tasks', err);
      }
    });
  }

  //  Add to recents
  addToRecents(task: any) {
    let recents = JSON.parse(localStorage.getItem('recents') || '[]');
    recents = recents.filter((r: any) => r.id !== task.id);
    recents.unshift({
      id: task.id,
      title: task.title,
      source: task.status
    });
    if (recents.length > 20) {
      recents.pop();
    }
    localStorage.setItem('recents', JSON.stringify(recents));
    this.recents = recents;
  }

  closePanel() {
    this.selectedTask = null;
  }

  onTaskUpdated(updatedTask: TaskResponse) {
    this.selectedTask = updatedTask;
    // UPDATE RECENTS
    let recents = JSON.parse(localStorage.getItem('recents') || '[]');

    recents = recents.map((r: any) => {
      if (r.id === updatedTask.id) {
        return {
          ...r,
          source: updatedTask.status,
          title: updatedTask.title
        };
      }
      return r;
    });
    localStorage.setItem('recents', JSON.stringify(recents));
    this.recents = recents;
  }

  toggleAssigned(): void {
    this.isAssignedExpanded = !this.isAssignedExpanded;
  }

  togglePersonal(): void {
    this.isPersonalExpanded = !this.isPersonalExpanded;
  }

  toggleRecents(): void {
    this.isRecentsExpanded = !this.isRecentsExpanded;
  }

}
