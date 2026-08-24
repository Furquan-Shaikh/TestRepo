import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { EMPLOYEE_HR_ME_BASE_URL } from '../config/employee-hr-api.config';
import { PaginatedResponse, Ticket, TicketDetails } from '../models/helpdesk-ticket.model';

@Injectable({
  providedIn: 'root',
})
export class HelpdeskService {
  private readonly helpdeskBaseUrl = `${EMPLOYEE_HR_ME_BASE_URL}/helpdesk/tickets`;

  constructor(private readonly http: HttpClient) {}

  getTickets(page: number, size: number): Observable<PaginatedResponse<Ticket>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PaginatedResponse<Ticket>>(this.helpdeskBaseUrl, { params });
  }

  getTicketDetails(id: string): Observable<TicketDetails> {
    return this.http.get<TicketDetails>(`${this.helpdeskBaseUrl}/${encodeURIComponent(id)}`);
  }

  createTicket(formData: FormData): Observable<Ticket> {
    return this.http.post<Ticket>(this.helpdeskBaseUrl, formData);
  }
}
