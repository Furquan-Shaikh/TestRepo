import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

interface DescriptionEntry {
  dateOnly: string;
  formattedDate: string;
  description: string;
  isLiked: boolean;
}

@Component({
  selector: 'app-team-card-modal',
  standalone: true,
  imports: [CommonModule, MatDialogModule, FormsModule, MatIconModule, MatSnackBarModule, MatDatepickerModule, MatNativeDateModule, MatFormFieldModule, MatInputModule],
  templateUrl: './team-card-modal.component.html',
  styleUrls: ['./team-card-modal.component.scss']
})
export class TeamCardModalComponent {
  currentDescription: string = '';
  isViewingHistory: boolean = false;
  isDescriptionSubmittedToday: boolean = false;
  history: DescriptionEntry[] = [];
  currentStackIndex: number = -1;
  isLiked: boolean = false;
  isCalendarMode: boolean = false;
  
  // Tracks the current date context for accurate prev/next navigation
  viewingDateOnly: string = ''; 

  // Unified like count tracking
  likeCount: number = 0;
  entryLikeCount: number = 0;

  today: Date = new Date();

  constructor(
    public dialogRef: MatDialogRef<TeamCardModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { person: any },
    private snackBar: MatSnackBar
  ) {
    this.loadDescriptionHistory();
  }

  get canEnterDescription(): boolean {
    return !this.isDescriptionSubmittedToday && !this.isViewingHistory && !this.isCalendarMode;
  }

  // Merged duplicate date logic into one reusable method
  private formatDateToOnly(date: Date = new Date()): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  loadDescriptionHistory(): void {
    const key = `description_stack_${this.data.person.name}`;
    const stored = localStorage.getItem(key);
    
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        this.history = Array.isArray(parsed) ? parsed : []; 
        
        const todayDate = this.formatDateToOnly();
        const todayEntry = this.history.find(entry => entry.dateOnly === todayDate);
        this.isDescriptionSubmittedToday = !!todayEntry;

        if(this.isDescriptionSubmittedToday && todayEntry) {
          this.currentDescription = todayEntry.description;
          this.isLiked = todayEntry.isLiked;
          this.isViewingHistory = true;
          this.currentStackIndex = this.history.indexOf(todayEntry);
          this.viewingDateOnly = todayEntry.dateOnly;
        } else {
          this.currentDescription = ''; 
          this.isLiked = false;
        }
      } catch (e) {
        this.history = [];
        this.isLiked = false;
      }
    } else {
      this.history = [];
      this.isLiked = false;
    }
    
    this.updateLikeCounts();
    this.isCalendarMode = false;
  }

  submitDescription(): void {
    if (this.currentDescription.trim()) {
      const key = `description_stack_${this.data.person.name}`;
      const todayDateOnly = this.formatDateToOnly();
      const formattedDate = new Date().toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });

      const newEntry: DescriptionEntry = {
        dateOnly: todayDateOnly,
        formattedDate: formattedDate,
        description: this.currentDescription.trim(),
        isLiked: this.isLiked
      };

      this.history.push(newEntry);
      localStorage.setItem(key, JSON.stringify(this.history));

      this.isDescriptionSubmittedToday = true;
      this.isViewingHistory = true;
      this.currentStackIndex = this.history.length - 1;
      this.viewingDateOnly = todayDateOnly;
      this.isCalendarMode = false;
      
      this.updateLikeCounts();
      this.showSnackBar('Description saved successfully!', 3000);
    }
  }

  toggleLike(): void {
    if (this.currentStackIndex >= 0) {
      const entry = this.history[this.currentStackIndex];
      entry.isLiked = !entry.isLiked;
      this.isLiked = entry.isLiked;

      const key = `description_stack_${this.data.person.name}`;
      localStorage.setItem(key, JSON.stringify(this.history));

      this.updateLikeCounts();
      this.showSnackBar(this.isLiked ? 'Liked!' : 'Unliked', 1000);
    } else if (!this.isCalendarMode && !this.isDescriptionSubmittedToday) {
      // Liking a new entry before submitting
      this.isLiked = !this.isLiked;
      this.updateLikeCounts();
    }
  }

  showPreviousDescription(): void {
    if (this.history.length === 0) {
      this.showSnackBar('No previous descriptions available!', 3000);
      return;
    }

    if (!this.isViewingHistory) {
      this.isViewingHistory = true;
      this.currentStackIndex = this.history.length - 1;
    } else {
      if (this.currentStackIndex > 0) {
        // Normal chronological step back
        this.currentStackIndex--;
      } else if (this.currentStackIndex === -1 && this.isCalendarMode) {
        // If they clicked an empty date on the calendar, find the closest previous entry
        let foundIndex = -1;
        for (let i = this.history.length - 1; i >= 0; i--) {
          if (this.history[i].dateOnly < this.viewingDateOnly) {
            foundIndex = i;
            break;
          }
        }
        if (foundIndex !== -1) {
          this.currentStackIndex = foundIndex;
        } else {
          this.showSnackBar('This is the oldest description', 3000);
          return;
        }
      } else {
        this.showSnackBar('This is the oldest description', 3000);
        return;
      }
    }

    this.loadEntryData(this.currentStackIndex);
  }

  showNextDescription(): void {
    if (this.currentStackIndex !== -1 && this.currentStackIndex < this.history.length - 1) {
      // Normal chronological step forward
      this.currentStackIndex++;
      this.loadEntryData(this.currentStackIndex);
    } else if (this.currentStackIndex === -1 && this.isCalendarMode) {
      // If they clicked an empty date on the calendar, find the closest next entry
      let foundIndex = -1;
      for (let i = 0; i < this.history.length; i++) {
        if (this.history[i].dateOnly > this.viewingDateOnly) {
          foundIndex = i;
          break;
        }
      }
      
      if (foundIndex !== -1) {
        this.currentStackIndex = foundIndex;
        this.loadEntryData(this.currentStackIndex);
      } else {
        // Drop out of history to write a new one if no future entries exist
        this.exitHistoryMode();
      }
    } else if (this.currentStackIndex === this.history.length - 1) {
      const todayDate = this.formatDateToOnly();
      const todayEntry = this.history.find(e => e.dateOnly === todayDate);

      if (todayEntry) {
        this.showSnackBar('You are viewing the latest description.', 3000);
      } else {
        this.exitHistoryMode();
      }
    }
  }

  onDateSelected(event: any): void {
    const selectedDate = event instanceof Date ? event : event?.value;
    if (!selectedDate) return;

    const selectedDateOnly = this.formatDateToOnly(selectedDate);
    this.isCalendarMode = true;
    this.isViewingHistory = true; 
    
    // Set our anchor point for chronological navigation
    this.viewingDateOnly = selectedDateOnly; 

    const entryIndex = this.history.findIndex(e => e.dateOnly === selectedDateOnly);

    if (entryIndex !== -1) {
      this.currentStackIndex = entryIndex;
      this.loadEntryData(entryIndex);
    } else {
      // Handle scenario where selected date has no data yet
      this.currentStackIndex = -1;
      this.currentDescription = '';
      this.isLiked = false;
      this.updateLikeCounts();

      const formatted = selectedDate.toLocaleDateString('en-US', { 
        year: 'numeric', month: 'long', day: 'numeric' 
      });
      this.showSnackBar(`No entries are registered on ${formatted}`, 3000);
    }
  }

  // Helper method to keep UI state in sync
  private loadEntryData(index: number): void {
    const entry = this.history[index];
    this.currentDescription = entry.description;
    this.isLiked = entry.isLiked;  
    this.viewingDateOnly = entry.dateOnly; // Update anchor point as user navigates

    this.updateLikeCounts();
  }

  // Helper method to reset viewing state for a fresh entry
  private exitHistoryMode(): void {
    this.isViewingHistory = false;
    this.currentStackIndex = -1;
    this.currentDescription = '';
    this.isLiked = false;
    this.updateLikeCounts();
  }

  // Helper method to stabilize like count logic
  private updateLikeCounts(): void {
    this.likeCount = this.isLiked ? 1 : 0;
    this.entryLikeCount = this.likeCount;
  }

  showSnackBar(message: string, duration: number): void {
    this.snackBar.open(message, 'Close', {
      duration: duration,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: ['snackbar-custom']
    });
  }

  close(): void {
    this.dialogRef.close();
  }
}