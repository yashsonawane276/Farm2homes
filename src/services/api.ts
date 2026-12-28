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

const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');

export const API_BASE_URL = RAW_API_BASE;

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return RAW_API_BASE ? `${RAW_API_BASE}${normalizedPath}` : normalizedPath;
}

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
  isStaticFallback?: boolean;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<ApiResult<T>> {
  const response = await fetch(apiUrl(url), init);
  const contentType = response.headers.get('content-type') ?? '';
  let payload: unknown = null;
  let parsedJson = false;
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
      parsedJson = true;
    } catch {
      payload = null;
    }
  } else {
    // GitHub Pages and static hosts return HTML 404 pages for /api/* routes.
    try {
      const text = await response.text();
      if (text.trim().startsWith('{') || text.trim().startsWith('[')) {
        payload = JSON.parse(text);
        parsedJson = true;
      }
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const looksLikeStaticHost = !parsedJson && (response.status === 404 || response.status === 405);
    const error =
      payload && typeof payload === 'object' && 'error' in payload && typeof (payload as { error?: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : looksLikeStaticHost
          ? 'Backend API is not connected on this static site. Deploy the Express server and set VITE_API_BASE_URL, or use Preview Mode to explore the storefront.'
          : 'Request failed. Please try again.';
    return { ok: false, status: response.status, error, isStaticFallback: looksLikeStaticHost };
  }

  if (!parsedJson) {
    return {
      ok: false,
      status: response.status,
      error: 'Backend API returned an unexpected non-JSON response.',
      isStaticFallback: true,
    };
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

export interface AssistantMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AssistantRequestContext {
  regionCode?: string;
  currencySymbol?: string;
  pinCode?: string;
  products?: Array<{
    name: string;
    category: string;
    priceInr: number;
    unit: string;
    stock: number;
    organic: boolean;
    farmName?: string;
    deliveryMinutes?: number;
    description?: string;
  }>;
  orders?: Array<{
    id: string;
    status: string;
    totalInr: number;
    slot: string;
    itemNames: string[];
    deliveryPartnerName?: string;
    city?: string;
    refundStatus?: string;
  }>;
  faqs?: Array<{ q: string; a: string }>;
}

export const assistantApi = {
  chat: (payload: { messages: AssistantMessage[]; context?: AssistantRequestContext }) =>
    requestJson<{ reply: string }>('/api/assistant', {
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
