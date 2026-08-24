export enum TicketStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  WAITING_ON_EMPLOYEE = 'WAITING_ON_EMPLOYEE',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type TicketSenderRole = 'EMPLOYEE' | 'HR_AGENT';

export interface Ticket {
  id: string;
  category: string;
  subject: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  createdAt: string;
}

export interface TicketMessage {
  id: string;
  message: string;
  senderRole: TicketSenderRole;
  timestamp: string;
  attachmentUrl?: string;
}

export interface TicketDetails extends Ticket {
  messages: TicketMessage[];
}

export interface PaginatedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
}
