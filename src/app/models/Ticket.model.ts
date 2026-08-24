export interface TaskResponse {
  id: number;
  parentId?: number;
  title: string;
  description?: string;
  status: string;
  priority: string;
  type: string;
  dueDate?: string;  
  assignedTo?: number;
  assignedToName?: string;
  createdBy?: number;
  createdByName?: string;
  createdAt?: string;
  updatedAt?: string;
  children?: TaskResponse[];
}

export interface CreateTaskRequest {
  title: string;
  description?: string;
  priority: string;
  status: string;
  type: string;
  parentId?: number | null;
  dueDate?: string | null;  
}