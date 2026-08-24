import { AfterViewInit, Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { TicketService } from 'src/app/core/services/Ticket/ticket.service';
import { ActivatedRoute } from '@angular/router';
import Quill from 'quill';
import { QuillStorageService } from 'src/app/core/services/Ticket/quill-storage.service';
import { UserService } from 'src/app/core/services/userservice/user.service';
import { AuthService } from 'src/app/core/services/authservice/auth.service';

@Component({
  selector: 'app-raise-ticket',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './raise-ticket.component.html',
  styleUrls: ['./raise-ticket.component.scss']
})
export class RaiseTicketComponent implements OnInit, AfterViewInit {

  usersList: any[] = [];
  currentUserId: number = 0;
  usersMap: any = {};
  ticketForm!: FormGroup;
  searchText: string = '';
  filteredUsers: any[] = [];
  showDropdown: boolean = false;

  @ViewChild('editorContainer')
  editorContainer!: ElementRef;

  private quill!: Quill;

  constructor(
    private fb: FormBuilder,
    private ticketService: TicketService,
    private route: ActivatedRoute,
    private quillStorage: QuillStorageService,
    private userService: UserService,
    private authService: AuthService,
  ) { }

  ngAfterViewInit(): void {
    this.quill = new Quill(this.editorContainer.nativeElement, {
      theme: 'snow'
    });
  }

  @HostListener('document:click', ['$event'])
  handleClickOutside(event: any) {
    this.showDropdown = false;
  }

  ngOnInit(): void {
    const userId = this.authService.getUserId();
    this.currentUserId = Number(userId);

    this.ticketForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(3)]],
      priority: ['LOW', Validators.required],
      status: ['TO_DO', Validators.required],
      type: ['TICKET', Validators.required],
      parentId: [null],
      dueDate: [null, Validators.required],
      assignedTo: [this.currentUserId, Validators.required],
    });

    this.route.queryParams.subscribe(params => {

      if (params['type'] === 'PERSONAL') {
        this.ticketForm.patchValue({
          type: 'PERSONAL'
        });
      }

      // Existing status logic
      const allowedStatuses = ['TO_DO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETE'];
      let status = params['status'];
      if (!allowedStatuses.includes(status)) {
        status = 'TO_DO';
      }
      this.ticketForm.patchValue({ status });
    });
    this.loadUsers();
  }

  // ================= USERS =================
  loadUsers(): void {
    this.userService.getAllUsers().subscribe({
      next: (res: any) => {

        this.usersList = Array.isArray(res) ? res : (res.data || []);
        this.filteredUsers = [...this.usersList];

        this.usersMap = {};
        this.usersList.forEach((u: any) => {
          this.usersMap[u.id] =
            (u.firstName || '') + ' ' + (u.lastName || '');
        });
      },
      error: (err) => {
        console.error('Error loading users:', err);
      }
    });
  }

  // ================= VALIDATION =================
  isFieldInvalid(field: string): boolean {
    const control = this.ticketForm.get(field);
    return !!(control && control.invalid && control.touched);
  }

  searchUsers(): void {
    const text = this.searchText.toLowerCase();
    this.filteredUsers = this.usersList.filter((u: any) =>
      (`${u.firstName} ${u.lastName}`).toLowerCase().includes(text)
    );
    if (!text) {
      this.filteredUsers = [...this.usersList];
    }
  }

  // SELECT USER
  selectUser(user: any): void {
    console.log("CLICKED:", user); // debug
    this.ticketForm.patchValue({
      assignedTo: user.id
    });
    this.searchText = user.firstName + ' ' + user.lastName;
    this.showDropdown = false;
  }


  onSubmit(): void {
  if (this.ticketForm.invalid) {
    this.ticketForm.markAllAsTouched();
    return;
  }

  const formValue = this.ticketForm.value;

  const request = {
    ...formValue,
    assignedTo: formValue.assignedTo ? Number(formValue.assignedTo) : null,
    description: this.quill.getText().trim()   // ✅ actually include it
  };

  console.log("FINAL REQUEST:", request);

  this.ticketService.createTask(request).subscribe({
    next: async (response) => {
      const ticketId = response.id;
      const delta = this.quill.getContents();
      await this.quillStorage.save(ticketId, delta);  // keep this if you still want
                                                          // the rich formatting cached
                                                          // separately — harmless either way
      console.log('Ticket Created:', response);
      alert('Task created successfully!');

      this.ticketForm.reset({
        priority: 'LOW',
        status: 'TO_DO',
        parentId: null,
        type: this.ticketForm.value.type,
        assignedTo: this.currentUserId
      });
      this.quill.setContents([]);
    },
    error: (err) => {
      console.error('Error creating ticket:', err);
      alert('⚠️ Failed to create task.');
    }
  });
}
}