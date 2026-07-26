// Auth service — replaces Angular AuthService
// Token stored in sessionStorage (browser session only, no cross-tab persistence)

const API_BASE = 'http://localhost:8080/api/v1/auth';

export interface LoginResponse {
  token: string;
  email: string;
  role: string;
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  const res = await fetch(`${API_BASE}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw Object.assign(new Error(body?.error ?? 'Authentication failed'), { status: res.status });
  }
  const data: LoginResponse = await res.json();
  sessionStorage.setItem('mednode_token', data.token);
  sessionStorage.setItem('mednode_user', JSON.stringify(data));
  return data;
}

export function logout(): void {
  sessionStorage.removeItem('mednode_token');
  sessionStorage.removeItem('mednode_user');
}

export function getToken(): string | null {
  return sessionStorage.getItem('mednode_token');
}

export function getStoredUser(): LoginResponse | null {
  const raw = sessionStorage.getItem('mednode_user');
  return raw ? (JSON.parse(raw) as LoginResponse) : null;
}

export function getUserEmail(): string | null {
  return getStoredUser()?.email ?? null;
}

export function getUserRole(): string | null {
  return getStoredUser()?.role ?? null;
}

export function isLoggedIn(): boolean {
  return !!getToken();
}
