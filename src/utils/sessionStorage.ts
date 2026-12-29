/**
 * ============================================================================
 * SECTION: CLIENT AUTH SESSION PERSISTENCE HELPER
 * FILE:    src/utils/sessionStorage.ts
 * PURPOSE: Persists server-issued Bearer AuthSession objects per role and preview mode
 *          so authenticated users stay signed in across page refreshes and Back/Forward
 *          navigation until they explicitly log out or their server session returns 401.
 * API/ENV: Uses localStorage keys `fam2home_sessions_v1` and `fam2home_preview_v1`.
 * ============================================================================
 */
import type { AuthRole, AuthUser } from '../types';
import type { AuthSession } from '../components/auth/AuthGate';

export const SESSIONS_STORAGE_KEY = 'fam2home_sessions_v1';
export const PREVIEW_MODE_STORAGE_KEY = 'fam2home_preview_v1';

const VALID_AUTH_ROLES: AuthRole[] = ['customer', 'farmer', 'admin', 'delivery'];

function isValidAuthUser(value: unknown, expectedRole: AuthRole): value is AuthUser {
  if (!value || typeof value !== 'object') return false;
  const u = value as Record<string, unknown>;
  return (
    typeof u.id === 'string' &&
    u.id.length > 0 &&
    typeof u.name === 'string' &&
    typeof u.email === 'string' &&
    u.role === expectedRole
  );
}

function isValidSession(value: unknown, expectedRole: AuthRole): value is AuthSession {
  if (!value || typeof value !== 'object') return false;
  const s = value as Record<string, unknown>;
  return (
    typeof s.token === 'string' &&
    s.token.trim().length > 0 &&
    isValidAuthUser(s.user, expectedRole)
  );
}

export function loadPersistedSessions(): Partial<Record<AuthRole, AuthSession>> {
  try {
    const raw = localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const record = parsed as Record<string, unknown>;
    const restored: Partial<Record<AuthRole, AuthSession>> = {};
    for (const role of VALID_AUTH_ROLES) {
      if (isValidSession(record[role], role)) {
        restored[role] = record[role];
      }
    }
    return restored;
  } catch {
    try {
      localStorage.removeItem(SESSIONS_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    return {};
  }
}

export function savePersistedSessions(sessions: Partial<Record<AuthRole, AuthSession>>): void {
  try {
    const hasAny = VALID_AUTH_ROLES.some((r) => Boolean(sessions[r]));
    if (!hasAny) {
      localStorage.removeItem(SESSIONS_STORAGE_KEY);
      return;
    }
    localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
  } catch {
    // ignore storage quota errors
  }
}

export function loadPersistedPreviewMode(): boolean {
  try {
    return localStorage.getItem(PREVIEW_MODE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function savePersistedPreviewMode(enabled: boolean): void {
  try {
    if (enabled) {
      localStorage.setItem(PREVIEW_MODE_STORAGE_KEY, 'true');
    } else {
      localStorage.removeItem(PREVIEW_MODE_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}
