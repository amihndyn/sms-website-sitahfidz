import type { AppBootstrapPayload } from '../types';

// Hold Bearer session token strictly in memory (never localStorage/sessionStorage)
let sessionToken: string | null = null;

export function setAuthToken(token: string | null) {
  sessionToken = token;
}

export function getAuthToken(): string | null {
  return sessionToken;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };
  if (sessionToken) {
    headers.Authorization = `Bearer ${sessionToken}`;
  }
  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
  });
  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    const errMsg =
      (data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Permintaan gagal (${response.status}).`);
    throw new ApiError(errMsg, response.status);
  }
  return data as T;
}

export async function fetchAuthStatus(): Promise<{
  needsAdminSetup: boolean;
  schoolName: string;
  academicYearLabel: string;
  dbEngine: 'neon-postgresql' | 'local-persistent';
  neonConfigured: boolean;
}> {
  return apiRequest('/auth/status');
}

export async function setupInitialAdmin(input: {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<{ token: string; payload: AppBootstrapPayload }> {
  const res = await apiRequest<{ token: string; payload: AppBootstrapPayload }>('/auth/setup-admin', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  setAuthToken(res.token);
  return res;
}

export async function loginWithPassword(
  email: string,
  password: string
): Promise<{ token: string; payload: AppBootstrapPayload }> {
  const res = await apiRequest<{ token: string; payload: AppBootstrapPayload }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setAuthToken(res.token);
  return res;
}

export async function logoutSession(): Promise<void> {
  try {
    await apiRequest('/auth/logout', { method: 'POST' });
  } finally {
    setAuthToken(null);
  }
}

export async function fetchBootstrap(): Promise<AppBootstrapPayload> {
  return apiRequest('/bootstrap');
}
