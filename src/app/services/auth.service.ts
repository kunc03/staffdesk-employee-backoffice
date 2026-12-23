import { Injectable, computed, signal } from '@angular/core';

export interface HardcodedUser {
  username: string;
  password: string;
  displayName: string;
  role: string;
}

export interface AuthSession {
  username: string;
  displayName: string;
  role: string;
}

const STORAGE_KEY = 'staffdesk_auth_session';

export const DEMO_USERS: readonly HardcodedUser[] = [
  {
    username: 'admin',
    password: 'password123',
    displayName: 'System Administrator',
    role: 'HR Backoffice Admin',
  },
  {
    username: 'hr.lead',
    password: 'staffdesk2026',
    displayName: 'People Operations Lead',
    role: 'HR Manager',
  },
];

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly _currentUser = signal<AuthSession | null>(this.restoreSession());

  readonly currentUser = this._currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this._currentUser() !== null);

  login(username: string, password: string): { ok: boolean; error?: string } {
    const normalizedUsername = username.trim().toLowerCase();
    const trimmedPassword = password.trim();

    if (!normalizedUsername || !trimmedPassword) {
      return { ok: false, error: 'Username and password are required.' };
    }

    const matchedUser = DEMO_USERS.find(
      (account) =>
        account.username.toLowerCase() === normalizedUsername &&
        account.password === trimmedPassword,
    );

    if (!matchedUser) {
      return { ok: false, error: 'Invalid username or password. Please try again.' };
    }

    const session: AuthSession = {
      username: matchedUser.username,
      displayName: matchedUser.displayName,
      role: matchedUser.role,
    };

    this._currentUser.set(session);
    this.persistSession(session);
    return { ok: true };
  }

  logout(): void {
    this._currentUser.set(null);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage access errors in restricted environments
    }
  }

  private persistSession(session: AuthSession): void {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage access errors in restricted environments
    }
  }

  private restoreSession(): AuthSession | null {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw) as Partial<AuthSession>;
      if (parsed && typeof parsed.username === 'string' && typeof parsed.displayName === 'string') {
        return {
          username: parsed.username,
          displayName: parsed.displayName,
          role: typeof parsed.role === 'string' ? parsed.role : 'Staff',
        };
      }
      return null;
    } catch {
      return null;
    }
  }
}
