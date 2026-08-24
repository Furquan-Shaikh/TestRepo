import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TicketDetails, TicketMessage, TicketStatus } from 'src/app/modules/employee-hr/models/helpdesk-ticket.model';

@Component({
  selector: 'app-ticket-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ticket-detail.component.html',
  styleUrl: './ticket-detail.component.scss',
})
export class TicketDetailComponent {
  @Input() ticket: TicketDetails | null = null;
  @Input() isSubmittingReply = false;

  @Output() replySubmit = new EventEmitter<{ message: string; attachment: File | null }>();

  readonly ticketStatus = TicketStatus;

  replyMessage = '';
  selectedReplyAttachment: File | null = null;

  get isReplyDisabled(): boolean {
    return this.ticket?.status === TicketStatus.CLOSED;
  }

  get hasMessages(): boolean {
    return (this.ticket?.messages?.length ?? 0) > 0;
  }

  onReplyAttachmentSelected(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    this.selectedReplyAttachment = input?.files?.[0] ?? null;
  }

  submitReply(): void {
    const message = this.replyMessage.trim();
    if (!message || this.isReplyDisabled) {
      return;
    }

    this.replySubmit.emit({
      message,
      attachment: this.selectedReplyAttachment,
    });

    this.replyMessage = '';
    this.selectedReplyAttachment = null;
  }

  trackByMessageId(_: number, message: TicketMessage): string {
    return message.id;
  }
}
