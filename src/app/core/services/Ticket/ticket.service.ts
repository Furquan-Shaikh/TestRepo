import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { TaskResponse, CreateTaskRequest } from 'src/app/models/Ticket.model';

export interface MessageItem {
  id: number;
  taskId: number;
  message: string;
  senderId: number;
  senderName?: string;
  createdAt: string;
  senderInitials?: string;
}

export interface TeamMember {
  userId: number;
  name: string;
  role: string;
  totalAssignedTasks: number;
  openTasksCount: number;
  inProgressTasksCount: number;
  inReviewTasksCount: number;
  completedTasksCount: number;
}

export interface UserListItem {
  id: number;
  firstName: string;
  lastName: string;
  fullName: string;
  username: string;
  status?: string;
  email?: string;      // ✅ add
  bio?: string;        // ✅ add
  location?: string;   // ✅ add
  mobileNo?: string;   // ✅ add
  roles?: string[];    // ✅ add
}

export interface SearchResult {
  id: number;
  title: string;
  status: string;
  priority: string;
  type: string;
  parentId?: number;
}

export interface ChatMessage {
  id: number;
  senderId: number;
  senderName: string;
  receiverId: number;
  receiverName: string;
  message: string;
  createdAt: string;
  isRead: boolean;
}

export interface SendMessageRequest {
  receiverId: number;
  message: string;
}

@Injectable({
  providedIn: 'root'
})
export class TicketService {

  private baseUrl = 'http://localhost:8083/ticket-tasks';
  private teamUrl = 'http://localhost:8083/team';
  private chatUrl = 'http://localhost:8083/chat';

  constructor(private http: HttpClient) {}

  // ---- TASK APIs ----

  getRootTasks(): Observable<TaskResponse[]> {
    return this.http.get<TaskResponse[]>(`${this.baseUrl}?root=true`);
  }

  getChildTasks(parentId: number): Observable<TaskResponse[]> {
    return this.http.get<TaskResponse[]>(`${this.baseUrl}?parentId=${parentId}`);
  }

  createTask(request: CreateTaskRequest): Observable<TaskResponse> {
    return this.http.post<TaskResponse>(this.baseUrl, request);
  }

  getTaskById(id: number): Observable<TaskResponse> {
    return this.http.get<TaskResponse>(`${this.baseUrl}/${id}`);
  }

  assignTasks(taskId: number, assignedTo: number) {
    return this.http.patch(`${this.baseUrl}/${taskId}/assign`, { assignedTo });
  }

  updateTaskStatus(id: number, taskId: number, status: string): Observable<TaskResponse> {
    return this.http.patch<TaskResponse>(`${this.baseUrl}/${id}/status`, {
      status,
      taskId: String(taskId)
    });
  }

  // ---- TASK APIs ----

  getAssignedToMeTasks(): Observable<TaskResponse[]> {
    return this.http.get<TaskResponse[]>(`${this.baseUrl}/assigned-to-me`);
  }

  assignTask(id: number, assignedTo: number): Observable<TaskResponse> {
    return this.http.patch<TaskResponse>(`${this.baseUrl}/${id}/assign`, { assignedTo });
  }

  deleteTask(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  // ---- TEAM APIs ----

  getTeamMembers(): Observable<TeamMember[]> {
    return this.http.get<TeamMember[]>(`${this.teamUrl}/overview`);
  }

  // ---- USER APIs ----

  getAllUsers(): Observable<UserListItem[]> {
    return this.http.get<UserListItem[]>(`${this.baseUrl}/users`);
  }

  // ---- MESSAGE APIs ----

  getMessages(taskId: number): Observable<MessageItem[]> {
    return this.http.get<MessageItem[]>(`${this.baseUrl}/${taskId}/messages`);
  }

  addMessage(taskId: number, message: string): Observable<MessageItem> {
    return this.http.post<MessageItem>(
      `${this.baseUrl}/${taskId}/messages`,
      { message }
    );
  }

  sendChatMessage(request: SendMessageRequest): Observable<ChatMessage> {
    return this.http.post<ChatMessage>(`${this.chatUrl}/send`, request);
  }

  getConversation(otherUserId: number): Observable<ChatMessage[]> {
    return this.http.get<ChatMessage[]>(
      `${this.chatUrl}/conversation/${otherUserId}`
    );
  }

  markAsRead(senderId: number): Observable<void> {
    return this.http.patch<void>(`${this.chatUrl}/read/${senderId}`, {});
  }

  getTeamOverview(): Observable<TeamMember[]> {
    return this.http.get<TeamMember[]>(`${this.teamUrl}/overview`);
  }

  searchTasks(query: string): Observable<SearchResult[]> {
  return this.getRootTasks().pipe(
    map(rootTasks => {
      const q = query.toLowerCase().trim();
      const results: SearchResult[] = [];
      const flatten = (tasks: TaskResponse[]) => {
        tasks.forEach(task => {
          const matchesId    = String(task.id).includes(q);
          const matchesTitle = task.title.toLowerCase().includes(q);
          if (matchesId || matchesTitle) {
            results.push({
              id:       task.id,
              title:    task.title,
              status:   task.status,
              priority: task.priority,
              type:     task.type,
              parentId: task.parentId
            });
          }
          if (task.children?.length) {
            flatten(task.children); // recurse into subtasks
          }
        });
      };
      flatten(rootTasks);
      return results;
    })
  );
}
}