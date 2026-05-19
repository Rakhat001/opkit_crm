const API_BASE_URL = 'http://localhost:3001/api';

export const TaskStatus = {
  TODO: 'TODO',
  IN_PROGRESS: 'IN_PROGRESS',
  DONE: 'DONE',
} as const;

export type TaskStatus = typeof TaskStatus[keyof typeof TaskStatus];

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
}

export interface TaskStats {
  TODO: number;
  IN_PROGRESS: number;
  DONE: number;
}

async function request<T>(
  endpoint: string,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET',
  body?: unknown,
  token?: string | null
): Promise<T> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config: RequestInit = {
    method,
    headers,
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, config);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMessage = errorData.message || 'Что-то пошло не так';
    throw new Error(Array.isArray(errorMessage) ? errorMessage[0] : errorMessage);
  }

  if (method === 'DELETE') {
    return (await response.json().catch(() => ({}))) as T;
  }

  return response.json() as Promise<T>;
}

interface RegisterResponse {
  id: string;
  email: string;
}

interface LoginResponse {
  accessToken: string;
  user: {
    id: string;
    email: string;
  };
}

export const api = {
  register: (body: Record<string, unknown>) => request<RegisterResponse>('/auth/register', 'POST', body),
  login: (body: Record<string, unknown>) => request<LoginResponse>('/auth/login', 'POST', body),

  getTasks: (token: string) => request<Task[]>('/tasks', 'GET', undefined, token),
  createTask: (body: { title: string; description?: string }, token: string) =>
    request<Task>('/tasks', 'POST', body, token),
  updateTask: (id: string, body: { title?: string; description?: string; status?: TaskStatus }, token: string) =>
    request<Task>(`/tasks/${id}`, 'PATCH', body, token),
  deleteTask: (id: string, token: string) =>
    request<{ message: string }>(`/tasks/${id}`, 'DELETE', undefined, token),

  getStats: (token: string) => request<TaskStats>('/tasks/stats', 'GET', undefined, token),
};
