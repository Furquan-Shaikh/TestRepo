import { Component, ElementRef, HostListener, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, RouterOutlet } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import { TicketService, SearchResult } from 'src/app/core/services/Ticket/ticket.service';
import { TaskDetailPanelComponent } from '../task-detail-panel/task-detail-panel.component';
import { TaskResponse } from 'src/app/models/Ticket.model';

@Component({
  selector: 'app-ticket-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, RouterOutlet, FormsModule, TaskDetailPanelComponent],
  templateUrl: './ticket-layout.component.html',
  styleUrls: ['./ticket-layout.component.scss']
})
export class TicketLayoutComponent {

  showMyTasks   = false;
  searchQuery   = '';
  searchResults: SearchResult[] = [];
  showDropdown  = false;
  isSearching   = false;
  selectedTask: TaskResponse | null = null;

  private searchSubject = new Subject<string>();

  @ViewChild('searchWrapper') searchWrapper!: ElementRef;

  constructor(
    public router: Router,
    private ticketService: TicketService
  ) {
    // debounce — wait 300ms after user stops typing
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(query => {
        if (!query.trim() || query.trim().length < 1) {
          this.searchResults = [];
          this.showDropdown  = false;
          this.isSearching   = false;
          return [];
        }
        this.isSearching = true;
        return this.ticketService.searchTasks(query);
      })
    ).subscribe({
      next: (results) => {
        this.searchResults = results;
        this.showDropdown  = results.length > 0 || this.searchQuery.trim().length > 0;
        this.isSearching   = false;
      },
      error: () => { this.isSearching = false; }
    });
  }

  onSearchInput(): void {
    this.searchSubject.next(this.searchQuery);
  }

  onSearchFocus(): void {
    if (this.searchResults.length > 0) {
      this.showDropdown = true;
    }
  }

  clearSearch(): void {
    this.searchQuery  = '';
    this.searchResults = [];
    this.showDropdown  = false;
  }

  // click a result — fetch full task then open panel
  selectResult(result: SearchResult): void {
    this.showDropdown = false;
    this.searchQuery  = '';
    this.searchResults = [];
    this.ticketService.getTaskById(result.id).subscribe({
      next: (task) => { this.selectedTask = task; },
      error: () => {
        // fallback: construct minimal TaskResponse from search result
        this.selectedTask = result as unknown as TaskResponse;
      }
    });
  }

  closePanel(): void { this.selectedTask = null; }

  onTaskUpdated(updated: TaskResponse): void {
    this.selectedTask = updated;
  }

  // close dropdown when clicking outside
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.searchWrapper &&
        !this.searchWrapper.nativeElement.contains(event.target)) {
      this.showDropdown = false;
    }
  }

  // existing nav methods — unchanged
  toggleMyTasks()   { this.showMyTasks = !this.showMyTasks; }
  goToTaskHeader()  { this.router.navigate(['/layout/ticket/taskcard']); }
  goToStatusCard()  { this.router.navigate(['/layout/ticket/statuscard']); }
  goToCompleted()   { this.router.navigate(['/layout/ticket/completed']); }
  goToPersonalList(){ this.router.navigate(['/layout/ticket/personallist']); }

  // helper for dropdown status color
  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      TO_DO: 'badge-todo', IN_PROGRESS: 'badge-progress',
      IN_REVIEW: 'badge-review', COMPLETE: 'badge-complete'
    };
    return map[status] || 'badge-todo';
  }
}