import {
  Component, Input, Output, EventEmitter,
  OnInit, OnChanges, SimpleChanges, AfterViewInit,
  ViewChild, ElementRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { QuillStorageService } from 'src/app/core/services/Ticket/quill-storage.service';
import { TaskResponse } from 'src/app/models/Ticket.model';
import Quill from 'quill';
import { MessageItem, TicketService, UserListItem } from 'src/app/core/services/Ticket/ticket.service';

export interface UserItem {
  id: number;
  name: string;
  role: string;
  initials: string;
}

@Component({
  selector: 'app-task-detail-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './task-detail-panel.component.html',
  styleUrls: ['./task-detail-panel.component.scss']
})
export class TaskDetailPanelComponent implements OnInit, OnChanges, AfterViewInit {

  @Input() task: TaskResponse | null = null;
  @Output() closed = new EventEmitter<void>();
  @Output() taskUpdated = new EventEmitter<TaskResponse>();

  // ---- Description / Quill ----
  @ViewChild('descEditorContainer') descEditorContainer!: ElementRef;
  private quill!: Quill;
  isEditingDescription = false;
  isSavingDescription  = false;
  isDescExpanded       = false;
  descriptionHtml      = '';

  // ---- Messages ----
  messages: MessageItem[] = [];
  newMessage       = '';
  isSendingMessage = false;
  isLoadingMessages = false;

  // ---- Status ----
  statusOptions   = ['TO_DO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETE'];
  isEditingStatus = false;
  isUpdatingStatus = false;

  // ---- Subtasks ----
  subtasks: TaskResponse[] = [];
  isLoadingSubtasks = false;
  selectedSubtask: TaskResponse | null = null;

  // ---- Assignee / Users ----
  users: UserItem[] = [];
  isEditingAssignee = false;
  isLoadingUsers    = false;
  isAssigning       = false;

  constructor(
    private ticketService: TicketService,
    private quillStorage: QuillStorageService,
    private router: Router
  ) {}

  ngOnInit(): void {
    if (this.task) { this.init(); }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['task'] && this.task) {
      this.reset();
      this.init();
    }
  }

  ngAfterViewInit(): void {}

  // ============================================================
  // INIT / RESET
  // ============================================================

  private reset(): void {
    this.messages            = [];
    this.subtasks            = [];
    this.newMessage          = '';
    this.isEditingStatus     = false;
    this.isEditingDescription = false;
    this.isEditingAssignee   = false;
    this.isDescExpanded      = false;
    this.descriptionHtml     = '';
    this.selectedSubtask     = null;
    this.quill               = null!;
  }

  private init(): void {
    this.loadMessages();
    this.loadSubtasks();
    this.loadDescription();
    this.loadUsers();
  }

  // ============================================================
  // DESCRIPTION — IndexedDB via QuillStorageService
  // ============================================================

  private initQuill(): void {
    if (this.quill) return;
    if (!this.descEditorContainer) return;
    this.quill = new Quill(this.descEditorContainer.nativeElement, {
      theme: 'snow',
      placeholder: 'Add a description...',
      modules: {
        toolbar: [
          ['bold', 'italic', 'underline', 'strike'],
          [{ list: 'ordered' }, { list: 'bullet' }],
          ['blockquote', 'code-block'],
          ['link'], ['clean']
        ]
      }
    });
  }

  async loadDescription(): Promise<void> {
    if (!this.task) return;
    const stored: any = await this.quillStorage.load(this.task.id);
    if (stored?.description) {
      const tempQuill = new Quill(document.createElement('div'));
      tempQuill.setContents(stored.description);
      this.descriptionHtml = tempQuill.root.innerHTML;
    } else {
      this.descriptionHtml = '';
    }
  }

  async startEditingDescription(): Promise<void> {
    this.isEditingDescription = true;
    setTimeout(async () => {
      this.initQuill();
      if (this.task) {
        const stored: any = await this.quillStorage.load(this.task.id);
        if (stored?.description) { this.quill.setContents(stored.description); }
      }
      this.quill?.focus();
    }, 0);
  }

  async saveDescription(): Promise<void> {
    if (!this.task || !this.quill) return;
    this.isSavingDescription = true;
    const delta = this.quill.getContents();
    await this.quillStorage.save(this.task.id, delta);
    this.descriptionHtml      = this.quill.root.innerHTML;
    this.isEditingDescription = false;
    this.isSavingDescription  = false;
    this.quill                = null!;
  }

  cancelEditDescription(): void {
    this.isEditingDescription = false;
    this.quill = null!;
    this.loadDescription();
  }

  toggleDesc(): void { this.isDescExpanded = !this.isDescExpanded; }

  get hasLongDesc(): boolean { return (this.descriptionHtml?.length || 0) > 280; }

  // ============================================================
  // STATUS
  // ============================================================

  updateStatus(newStatus: string): void {
    if (!this.task) return;
    this.isUpdatingStatus = true;
    this.ticketService.updateTaskStatus(this.task.id, this.task.id, newStatus).subscribe({
      next: (updated: TaskResponse) => {
        this.task = updated;
        this.taskUpdated.emit(updated);
        this.isEditingStatus  = false;
        this.isUpdatingStatus = false;
      },
      error: (err) => {
        this.isUpdatingStatus = false;
        this.isEditingStatus  = false;

        // ✅ Read the message from backend response
        const backendMessage = err?.error?.message;

        if (err?.status === 403 && backendMessage) {
          alert(backendMessage);  // shows: "You are not allowed to modify this status until you assign this task"
        } else {
          alert('Failed to update status. Please try again.');
        }

        // ✅ Also remove the optimistic fallback that was silently swallowing the error
        // old code was: this.task = { ...this.task!, status: newStatus };
        // that was wrong — it updated the UI even on failure
      }
    });
  }

  // ============================================================
  // USERS / ASSIGNEE
  // ============================================================

  loadUsers(): void {
    this.isLoadingUsers = true;
    this.ticketService.getAllUsers().subscribe({
      next: (data: UserListItem[]) => {
        this.users = data.map(u => ({
          id: u.id,
          name: (u.fullName || `${u.firstName || ''} ${u.lastName || ''}`).trim()
                || u.username
                || `User ${u.id}`,
          role: '',
          initials: this.getInitials(
            (u.fullName || `${u.firstName || ''} ${u.lastName || ''}`).trim()
            || u.username
            || `U${u.id}`
          )
        }));
        this.isLoadingUsers = false;
      },
      error: () => {
        this.isLoadingUsers = false;
        this.users = [];
      }
    });
  }

  assignTask(userId: number): void {
    if (!this.task) return;
    this.isAssigning = true;
    this.ticketService.assignTask(this.task.id, userId).subscribe({
      next: (updated: TaskResponse) => {
        this.task = updated;
        this.taskUpdated.emit(updated);
        this.isEditingAssignee = false;
        this.isAssigning       = false;
      },
      error: () => {
        // Optimistic fallback
        this.task = { ...this.task!, assignedTo: userId };
        this.taskUpdated.emit(this.task!);
        this.isEditingAssignee = false;
        this.isAssigning       = false;
      }
    });
  }

  getAssigneeName(): string {
    if (!this.task?.assignedTo) return '';
    // ✅ First try assignedToName from backend, then local users list
    if (this.task.assignedToName) return this.task.assignedToName;
    const u = this.users.find(x => x.id === this.task!.assignedTo);
    return u ? u.name : `User ${this.task.assignedTo}`;
  }

  getAssigneeInitials(): string {
    return this.getInitials(
      this.getAssigneeName() || `U${this.task?.assignedTo}`
    );
  }

  // ✅ Created By — resolved from users list or backend field
  getCreatedByName(): string {
    if (!this.task?.createdBy) return 'Unknown';
    if (this.task.createdByName) return this.task.createdByName;
    const u = this.users.find(x => x.id === this.task!.createdBy);
    return u ? u.name : `User ${this.task.createdBy}`;
  }

  getCreatedByInitials(): string {
    return this.getInitials(
      this.getCreatedByName() || `U${this.task?.createdBy}`
    );
  }

  // ============================================================
  // SUBTASKS
  // ============================================================

  createSubtask(): void {
    if (!this.task) return;
    this.router.navigate(['/layout/ticket/raise'], {
      queryParams: {
        parentId: this.task.id,
        type: 'SUBTASK',
        status: this.task.status
      }
    });
  }

  openSubtask(sub: TaskResponse): void  { this.selectedSubtask = sub; }
  closeSubtask(): void                   { this.selectedSubtask = null; }

  onSubtaskUpdated(updated: TaskResponse): void {
    const idx = this.subtasks.findIndex(s => s.id === updated.id);
    if (idx !== -1) {
      this.subtasks[idx] = updated;
      this.subtasks = [...this.subtasks];
    }
    this.selectedSubtask = updated;
  }

  loadSubtasks(): void {
    if (!this.task) return;
    this.isLoadingSubtasks = true;
    this.ticketService.getChildTasks(this.task.id).subscribe({
      next: (data: TaskResponse[]) => {
        this.subtasks = data;
        this.isLoadingSubtasks = false;
      },
      error: () => { this.isLoadingSubtasks = false; }
    });
  }

  // ============================================================
  // MESSAGES
  // ============================================================

  loadMessages(): void {
    if (!this.task) return;
    this.isLoadingMessages = true;
    this.ticketService.getMessages(this.task.id).subscribe({
      next: (data: MessageItem[]) => {
        this.messages = data.map(m => ({
          ...m,
          senderInitials: this.getInitials(
            m.senderName || `User ${m.senderId}`
          )
        }));
        this.isLoadingMessages = false;
      },
      error: () => { this.isLoadingMessages = false; }
    });
  }

  sendMessage(): void {
    if (!this.newMessage.trim() || !this.task) return;
    this.isSendingMessage = true;
    this.ticketService.addMessage(this.task.id, this.newMessage.trim()).subscribe({
      next: (msg: MessageItem) => {
        this.messages.push({
          ...msg,
          senderInitials: this.getInitials(
            msg.senderName || `User ${msg.senderId}`
          )
        });
        this.newMessage       = '';
        this.isSendingMessage = false;
      },
      error: () => { this.isSendingMessage = false; }
    });
  }

  // ============================================================
  // HELPERS
  // ============================================================

  close(): void { this.closed.emit(); }

  getStatusClass(s: string): string {
    const map: Record<string, string> = {
      'TO_DO': 'status-todo',
      'IN_PROGRESS': 'status-inprogress',
      'IN_REVIEW': 'status-inreview',
      'COMPLETE': 'status-complete'
    };
    return map[s] || 'status-todo';
  }

  getPriorityClass(p: string): string {
    const map: Record<string, string> = {
      'LOW': 'priority-low',
      'MEDIUM': 'priority-medium',
      'HIGH': 'priority-high',
      'URGENT': 'priority-urgent'
    };
    return map[p] || 'priority-low';
  }

  getInitials(name: string): string {
    if (!name?.trim()) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }

  // ✅ accepts undefined — fixes NG5 compile error
  formatDate(d: string | undefined): string {
    if (!d) return '';
    return new Date(d).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      this.sendMessage();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('panel-backdrop')) {
      this.close();
    }
  }
}