import {
  Component, Input, Output, EventEmitter,
  OnInit, OnDestroy, ViewChild, ElementRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TicketService, ChatMessage, SendMessageRequest, TeamMember } from 'src/app/core/services/Ticket/ticket.service';
import { AuthService } from 'src/app/core/services/authservice/auth.service';
import { interval, Subscription } from 'rxjs';
import { switchMap } from 'rxjs/operators';

@Component({
  selector: 'app-chat-window',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chat-window.component.html',
  styleUrls: ['./chat-window.component.scss']
})
export class ChatWindowComponent implements OnInit, OnDestroy {

  @Input() targetUser: any = null;
  @Output() closed = new EventEmitter<void>();
  @ViewChild('messagesEnd') messagesEnd!: ElementRef;

  messages: ChatMessage[] = [];
  newMessage = '';
  isSending  = false;
  isLoading  = false;
  currentUserId: number = 0;
  taskStats: TeamMember | null = null;
  avatarGradient = '';

  private pollSub: Subscription | null = null;

  constructor(
    private ticketService: TicketService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.currentUserId = Number(this.authService.getUserId());
    this.avatarGradient = this.generateGradient(this.targetUser?.id || 0);
    this.loadMessages();
    this.loadTaskStats();
    this.startPolling();
  }

  ngOnDestroy(): void {
    this.pollSub?.unsubscribe();
  }

  // ---- Task Stats ----
  loadTaskStats(): void {
    this.ticketService.getTeamMembers().subscribe({
      next: (members) => {
        this.taskStats = members.find(
          m => m.userId === this.targetUser?.id
        ) || null;
      },
      error: () => { this.taskStats = null; }
    });
  }

  get completionRate(): number {
    if (!this.taskStats?.totalAssignedTasks) return 0;
    return Math.round(
      (this.taskStats.completedTasksCount / this.taskStats.totalAssignedTasks) * 100
    );
  }

  // ---- Messages ----
  loadMessages(): void {
    if (!this.targetUser) return;
    this.isLoading = true;
    this.ticketService.getConversation(this.targetUser.id).subscribe({
      next: (msgs) => {
        this.messages = msgs;
        this.isLoading = false;
        this.scrollToBottom();
        this.ticketService.markAsRead(this.targetUser.id).subscribe();
      },
      error: () => { this.isLoading = false; }
    });
  }

  startPolling(): void {
    this.pollSub = interval(5000).pipe(
      switchMap(() => this.ticketService.getConversation(this.targetUser.id))
    ).subscribe({
      next: (msgs) => {
        if (msgs.length !== this.messages.length) {
          this.messages = msgs;
          this.scrollToBottom();
        }
      }
    });
  }

  sendMessage(): void {
    if (!this.newMessage.trim() || !this.targetUser) return;
    this.isSending = true;
    const request: SendMessageRequest = {
      receiverId: this.targetUser.id,
      message: this.newMessage.trim()
    };
    this.ticketService.sendChatMessage(request).subscribe({
      next: (msg) => {
        this.messages.push(msg);
        this.newMessage = '';
        this.isSending  = false;
        this.scrollToBottom();
      },
      error: () => { this.isSending = false; }
    });
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  isMine(msg: ChatMessage): boolean {
    return msg.senderId === this.currentUserId;
  }

  getInitials(name: string): string {
    if (!name?.trim()) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }

  formatTime(dateStr: string): string {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleTimeString('en-US', {
      hour: '2-digit', minute: '2-digit'
    });
  }

  generateGradient(id: number): string {
    const h = (id * 47) % 360;
    return `linear-gradient(135deg, hsl(${h},50%,45%), hsl(${(h+40)%360},55%,50%))`;
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      this.messagesEnd?.nativeElement?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  }

  close(): void { this.closed.emit(); }
}