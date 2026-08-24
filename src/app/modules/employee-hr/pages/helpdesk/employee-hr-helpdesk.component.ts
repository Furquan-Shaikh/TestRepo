import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BehaviorSubject, EMPTY, Subject, map } from 'rxjs';
import { catchError, finalize, takeUntil } from 'rxjs/operators';
import { PaginatedResponse, Ticket, TicketDetails, TicketStatus } from '../../models/helpdesk-ticket.model';
import { TicketDetailComponent } from './components/ticket-detail/ticket-detail.component';
import { HelpdeskService } from '../../services/helpdesk.service';
import { SnackbarService } from 'src/app/shared/snackbar.service';

const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
const ALLOWED_ATTACHMENT_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];

@Component({
  selector: 'app-employee-hr-helpdesk',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, TicketDetailComponent],
  templateUrl: './employee-hr-helpdesk.component.html',
  styleUrl: './employee-hr-helpdesk.component.scss',
})
export class EmployeeHrHelpdeskComponent implements OnInit, OnDestroy {
  private readonly destroy$ = new Subject<void>();
  private readonly ticketsPageSubject = new BehaviorSubject<PaginatedResponse<Ticket>>({
    content: [],
    totalElements: 0,
    totalPages: 0,
    number: 0,
  });

  readonly ticketsPage$ = this.ticketsPageSubject.asObservable();
  readonly metrics$ = this.ticketsPage$.pipe(
    map((page) => {
      const activeStatuses = new Set<TicketStatus>([
        TicketStatus.OPEN,
        TicketStatus.IN_PROGRESS,
        TicketStatus.WAITING_ON_EMPLOYEE,
      ]);

      const activeTickets = page.content.filter((ticket) => activeStatuses.has(ticket.status)).length;
      const resolvedTickets = page.content.filter((ticket) => ticket.status === TicketStatus.RESOLVED).length;
      const closedTickets = page.content.filter((ticket) => ticket.status === TicketStatus.CLOSED).length;

      return {
        activeTickets,
        resolvedTickets,
        closedTickets,
      };
    })
  );

  isLoadingTickets = false;
  isSubmittingTicket = false;
  isSubmittingReply = false;
  isLoadingTicketDetails = false;
  loadErrorMessage = '';
  submitErrorMessage = '';
  ticketDetailErrorMessage = '';
  isUsingPreviewData = false;

  currentPage = 0;
  pageSize = 10;

  isRaiseRequestPanelOpen = false;
  selectedAttachmentFile: File | null = null;
  selectedTicketDetails: TicketDetails | null = null;

  readonly raiseRequestForm = this.formBuilder.group({
    category: ['', [Validators.required]],
    subject: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(120)]],
    description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(2000)]],
    attachment: [null as File | null],
  });

  readonly ticketCategories: string[] = [
    'Payroll',
    'Leave and Attendance',
    'IT Support',
    'HR General',
    'Policy Clarification',
  ];

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly helpdeskService: HelpdeskService,
    private readonly snackbarService: SnackbarService
  ) {}

  ngOnInit(): void {
    this.loadTickets(this.currentPage, this.pageSize);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  openRaiseRequestPanel(): void {
    this.isRaiseRequestPanelOpen = true;
  }

  closeRaiseRequestPanel(): void {
    this.isRaiseRequestPanelOpen = false;
    this.submitErrorMessage = '';
    this.selectedAttachmentFile = null;
    this.raiseRequestForm.reset({
      category: '',
      subject: '',
      description: '',
      attachment: null,
    });
  }

  onPageChange(page: number, size: number = this.pageSize): void {
    this.currentPage = Math.max(page, 0);
    this.pageSize = Math.max(size, 1);
    this.loadTickets(this.currentPage, this.pageSize);
  }

  retryLoadTickets(): void {
    this.loadTickets(this.currentPage, this.pageSize);
  }

  onTicketRowClick(ticketId: string): void {
    this.loadTicketDetails(ticketId);
  }

  submitTicketReply(event: { message: string; attachment: File | null }): void {
    if (!this.selectedTicketDetails || this.selectedTicketDetails.status === TicketStatus.CLOSED) {
      return;
    }

    // Preview-mode and local UI simulation for reply thread until backend reply API is added.
    this.isSubmittingReply = true;

    const updatedMessages = [
      ...this.selectedTicketDetails.messages,
      {
        id: `local-reply-${Date.now()}`,
        message: event.message,
        senderRole: 'EMPLOYEE' as const,
        timestamp: new Date().toISOString(),
        attachmentUrl: event.attachment ? '#' : undefined,
      },
    ];

    this.selectedTicketDetails = {
      ...this.selectedTicketDetails,
      messages: updatedMessages,
    };

    this.isSubmittingReply = false;
    this.snackbarService.show(
      this.isUsingPreviewData
        ? 'Preview mode: reply added locally.'
        : 'Reply added locally (backend reply API not configured yet).'
    );
  }

  onAttachmentSelected(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0] ?? null;
    const attachmentControl = this.raiseRequestForm.get('attachment');

    if (!attachmentControl) {
      return;
    }

    attachmentControl.setErrors(null);
    this.selectedAttachmentFile = null;

    if (!file) {
      attachmentControl.setValue(null);
      return;
    }

    if (file.size > MAX_ATTACHMENT_BYTES) {
      attachmentControl.setErrors({ maxFileSize: true });
      attachmentControl.markAsTouched();
      return;
    }

    if (!ALLOWED_ATTACHMENT_TYPES.includes(file.type)) {
      attachmentControl.setErrors({ invalidFileType: true });
      attachmentControl.markAsTouched();
      return;
    }

    this.selectedAttachmentFile = file;
    attachmentControl.setValue(file);
  }

  submitRaiseRequest(): void {
    if (this.raiseRequestForm.invalid) {
      this.raiseRequestForm.markAllAsTouched();
      return;
    }

    this.isSubmittingTicket = true;
    this.submitErrorMessage = '';

    const formValue = this.raiseRequestForm.getRawValue();
    const formData = new FormData();
    formData.append('category', formValue.category ?? '');
    formData.append('subject', formValue.subject ?? '');
    formData.append('description', formValue.description ?? '');

    if (this.selectedAttachmentFile) {
      formData.append('attachment', this.selectedAttachmentFile, this.selectedAttachmentFile.name);
    }

    this.helpdeskService
      .createTicket(formData)
      .pipe(
        takeUntil(this.destroy$),
        catchError((error) => {
          console.error('Failed to create ticket', error);

          if (error?.status === 413) {
            this.submitErrorMessage = 'Attachment is too large. Maximum file size is 5 MB.';
          } else if (error?.status === 403) {
            this.submitErrorMessage = 'You are not authorized to create this request.';
          } else {
            this.submitErrorMessage = 'Unable to submit request right now. Please try again.';
          }

          this.snackbarService.show(this.submitErrorMessage);
          return EMPTY;
        }),
        finalize(() => {
          this.isSubmittingTicket = false;
        })
      )
      .subscribe((createdTicket) => {
        this.prependTicketToCurrentPage(createdTicket);
        this.snackbarService.show('Helpdesk ticket created successfully.');
        this.closeRaiseRequestPanel();
      });
  }

  getAttachmentErrorMessage(): string {
    const attachmentControl = this.raiseRequestForm.get('attachment');
    if (!attachmentControl || !attachmentControl.errors) {
      return '';
    }

    if (attachmentControl.errors['maxFileSize']) {
      return 'File size must not exceed 5 MB.';
    }

    if (attachmentControl.errors['invalidFileType']) {
      return 'Only PDF, PNG, and JPG files are allowed.';
    }

    return '';
  }

  getFieldErrorMessage(fieldName: 'category' | 'subject' | 'description'): string {
    const control = this.raiseRequestForm.get(fieldName);

    if (!control || !control.touched || !control.errors) {
      return '';
    }

    if (control.errors['required']) {
      return 'This field is required.';
    }

    if (control.errors['minlength']) {
      if (fieldName === 'subject') {
        return 'Subject must be at least 5 characters.';
      }

      if (fieldName === 'description') {
        return 'Description must be at least 10 characters.';
      }
    }

    if (control.errors['maxlength']) {
      if (fieldName === 'subject') {
        return 'Subject must be at most 120 characters.';
      }

      if (fieldName === 'description') {
        return 'Description must be at most 2000 characters.';
      }
    }

    return 'Invalid value.';
  }

  getTicketStatusClass(status: TicketStatus): string {
    switch (status) {
      case TicketStatus.OPEN:
        return 'badge-open';
      case TicketStatus.IN_PROGRESS:
        return 'badge-in-progress';
      case TicketStatus.WAITING_ON_EMPLOYEE:
        return 'badge-waiting';
      case TicketStatus.RESOLVED:
        return 'badge-resolved';
      case TicketStatus.CLOSED:
        return 'badge-closed';
      default:
        return '';
    }
  }

  private loadTickets(page: number, size: number): void {
    this.isLoadingTickets = true;
    this.loadErrorMessage = '';
    this.isUsingPreviewData = false;

    this.helpdeskService
      .getTickets(page, size)
      .pipe(
        takeUntil(this.destroy$),
        catchError((error) => {
          console.error('Failed to load helpdesk tickets', error);
          const fallbackPage = this.getFallbackTicketsPage(page, size);
          this.isUsingPreviewData = true;
          this.loadErrorMessage = '';
          this.snackbarService.show('Helpdesk API failed. Showing preview data.');
          return [fallbackPage];
        }),
        finalize(() => {
          this.isLoadingTickets = false;
        })
      )
      .subscribe((response) => {
        this.ticketsPageSubject.next(response);
      });
  }

  private prependTicketToCurrentPage(ticket: Ticket): void {
    const current = this.ticketsPageSubject.value;

    if (this.currentPage !== 0) {
      this.loadTickets(this.currentPage, this.pageSize);
      return;
    }

    const updatedContent = [ticket, ...current.content].slice(0, this.pageSize);
    this.ticketsPageSubject.next({
      ...current,
      content: updatedContent,
      totalElements: current.totalElements + 1,
    });
  }

  private loadTicketDetails(ticketId: string): void {
    this.isLoadingTicketDetails = true;
    this.ticketDetailErrorMessage = '';

    if (this.isUsingPreviewData) {
      this.selectedTicketDetails = this.getFallbackTicketDetails(ticketId);
      this.isLoadingTicketDetails = false;
      return;
    }

    this.helpdeskService
      .getTicketDetails(ticketId)
      .pipe(
        takeUntil(this.destroy$),
        catchError((error) => {
          console.error('Failed to load ticket details', error);
          this.ticketDetailErrorMessage = 'Unable to load ticket conversation. Showing preview details.';
          this.snackbarService.show(this.ticketDetailErrorMessage);
          return [this.getFallbackTicketDetails(ticketId)];
        }),
        finalize(() => {
          this.isLoadingTicketDetails = false;
        })
      )
      .subscribe((details) => {
        this.selectedTicketDetails = details;
      });
  }

  private getFallbackTicketsPage(page: number, size: number): PaginatedResponse<Ticket> {
    const allTickets: Ticket[] = [
      {
        id: 'HD-2026-1001',
        category: 'Payroll',
        subject: 'Incorrect deduction in February payroll',
        description: 'Professional tax appears deducted twice in payslip.',
        status: TicketStatus.OPEN,
        priority: 'HIGH',
        createdAt: '2026-03-08T10:15:00Z',
      },
      {
        id: 'HD-2026-1002',
        category: 'IT Support',
        subject: 'VPN not connecting from home network',
        description: 'VPN handshake fails intermittently since last update.',
        status: TicketStatus.IN_PROGRESS,
        priority: 'MEDIUM',
        createdAt: '2026-03-07T08:35:00Z',
      },
      {
        id: 'HD-2026-1003',
        category: 'Leave and Attendance',
        subject: 'Half-day marked incorrectly',
        description: 'Swipe logs show complete hours but marked as half-day.',
        status: TicketStatus.WAITING_ON_EMPLOYEE,
        priority: 'LOW',
        createdAt: '2026-03-04T13:50:00Z',
      },
      {
        id: 'HD-2026-1004',
        category: 'HR General',
        subject: 'Employment verification letter request',
        description: 'Need verification letter for visa processing.',
        status: TicketStatus.RESOLVED,
        priority: 'MEDIUM',
        createdAt: '2026-02-28T09:10:00Z',
      },
      {
        id: 'HD-2026-1005',
        category: 'Policy Clarification',
        subject: 'Clarification on remote work reimbursement',
        description: 'Need details on internet reimbursement policy cap.',
        status: TicketStatus.CLOSED,
        priority: 'LOW',
        createdAt: '2026-02-20T16:20:00Z',
      },
    ];

    const safePage = Math.max(page, 0);
    const safeSize = Math.max(size, 1);
    const start = safePage * safeSize;
    const content = allTickets.slice(start, start + safeSize);

    return {
      content,
      totalElements: allTickets.length,
      totalPages: Math.ceil(allTickets.length / safeSize),
      number: safePage,
    };
  }

  private getFallbackTicketDetails(ticketId: string): TicketDetails {
    const page = this.ticketsPageSubject.value;
    const ticket = page.content.find((item) => item.id === ticketId) ?? {
      id: ticketId,
      category: 'HR General',
      subject: 'Helpdesk preview conversation',
      description: 'Preview ticket generated locally when API is unavailable.',
      status: TicketStatus.OPEN,
      priority: 'MEDIUM' as const,
      createdAt: new Date().toISOString(),
    };

    return {
      ...ticket,
      messages: [
        {
          id: `msg-${ticketId}-1`,
          message: 'Hello team, I need assistance with this request.',
          senderRole: 'EMPLOYEE',
          timestamp: ticket.createdAt,
        },
        {
          id: `msg-${ticketId}-2`,
          message: 'Thanks for reaching out. We are reviewing your request and will update shortly.',
          senderRole: 'HR_AGENT',
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        },
      ],
    };
  }
}
