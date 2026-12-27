/**
 * ============================================================================
 * SECTION: FRONTEND TYPED REST API CLIENT
 * FILE:    src/services/api.ts
 * PURPOSE: Single typed wrapper around fetch() for health, authentication, AI suggestions, and PhonePe/Paytm/GPay payment endpoints.
 * API/ENV: /api/health, /api/auth/*, /api/suggestions, /api/payments/*
 * EDIT:    Add new frontend-to-backend API calls here instead of scattering raw fetch() calls in components.
 * ============================================================================
 */
import type { AuthRole, AuthUser } from '../types';

export interface AuthStatusResponse {
  adminConfigured: boolean;
  envAdminActive: boolean;
  usersCount: number;
}

export interface AuthSessionResponse {
  token: string;
  user: AuthUser;
}

export interface SuggestionItem {
  title: string;
  reason: string;
  searchTerm: string;
}

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<ApiResult<T>> {
  const response = await fetch(url, init);
  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const error =
      payload && typeof payload === 'object' && 'error' in payload && typeof (payload as { error?: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : 'Request failed. Please try again.';
    return { ok: false, status: response.status, error };
  }

  return { ok: true, status: response.status, data: payload as T };
}

export const healthApi = {
  check: () => requestJson<{ ok: boolean; service: string; timestamp: string }>('/api/health'),
};

export const authApi = {
  status: () => requestJson<AuthStatusResponse>('/api/auth/status'),

  login: (payload: { role: AuthRole; email: string; password: string }) =>
    requestJson<AuthSessionResponse>('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  register: (payload: { role: AuthRole; name: string; email: string; password: string }) =>
    requestJson<AuthSessionResponse>('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  claimAdmin: (payload: { name: string; email: string; password: string }) =>
    requestJson<AuthSessionResponse>('/api/auth/claim-admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  me: (token: string) =>
    requestJson<{ user: AuthUser }>('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    }),

  logout: (token: string) =>
    requestJson<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }),

  loginWithFirebase: (idToken: string, role: AuthRole) =>
    requestJson<AuthSessionResponse>('/api/auth/firebase', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ role }),
    }),

  listUsers: (token: string) =>
    requestJson<{ users: Array<AuthUser & { authProvider: string; createdAt: string }> }>('/api/auth/users', {
      headers: { Authorization: `Bearer ${token}` },
    }),
};

export const stateApi = {
  load: (token: string) =>
    requestJson<{ payload: Record<string, unknown> | null; updatedAt: string | null }>('/api/state', {
      headers: { Authorization: `Bearer ${token}` },
    }),

  save: (token: string, payload: Record<string, unknown>) =>
    requestJson<{ ok: boolean; updatedAt: string }>('/api/state', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ payload }),
    }),
};

export const suggestionsApi = {
  getSuggestions: (payload: { goal: string; catalog: string[] }) =>
    requestJson<{ suggestions: SuggestionItem[] }>('/api/suggestions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
};

export type PaymentProvider = 'phonepe' | 'paytm' | 'gpay' | 'upi';

export interface PaymentIntentResponse {
  transactionRef: string;
  provider: PaymentProvider;
  amount: number;
  currency: string;
  upiVpa: string;
  payerVpa?: string;
  upiUri: string;
  appDeepLink: string;
  qrDataUrl: string;
  mode: 'live' | 'sandbox';
  status: 'pending' | 'paid' | 'failed';
  createdAt: string;
  expiresAt: number;
  verifiedAt?: string;
  gatewayReference?: string;
}

export interface PaymentConfigResponse {
  upiVpa: string;
  merchantName: string;
  providers: Record<PaymentProvider, { configured: boolean; mode: 'live' | 'sandbox' }>;
}

export const paymentsApi = {
  config: () => requestJson<PaymentConfigResponse>('/api/payments/config'),

  create: (payload: {
    provider: PaymentProvider;
    amount: number;
    currency: string;
    payerVpa?: string;
    note?: string;
  }) =>
    requestJson<PaymentIntentResponse>('/api/payments/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  verify: (payload: { transactionRef: string; outcome?: 'paid' | 'failed' }) =>
    requestJson<PaymentIntentResponse>('/api/payments/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
};
