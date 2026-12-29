// After "Session expired" the auth pages carry ?expired=true. That flag must stop a
// stale in-memory user from bouncing away, but not a sign-in completed on the page.
import '@testing-library/jest-dom/vitest';
import type { ComponentType } from 'react';
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

afterEach(() => cleanup());

vi.hoisted(() => {
  if (typeof globalThis.localStorage === 'undefined' || typeof globalThis.localStorage.getItem !== 'function') {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => { store.set(k, String(v)); },
        removeItem: (k: string) => { store.delete(k); },
        clear: () => { store.clear(); },
        key: (i: number) => Array.from(store.keys())[i] ?? null,
        get length() { return store.size; },
      },
    });
  }
});

const nav = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn(), query: '' }));
vi.mock('next/navigation', () => ({
  useRouter: () => nav,
  useSearchParams: () => new URLSearchParams(nav.query),
}));

const auth = vi.hoisted(() => ({
  state: { user: null as null | { role: string }, isAuthenticated: false, isLoading: false },
  refreshUser: vi.fn(),
}));
vi.mock('@/contexts/auth-context', async () => {
  const { useSyncExternalStore } = await import('react');
  const listeners = new Set<() => void>();
  let snapshot = auth.state;
  auth.refreshUser.mockImplementation(async () => {
    snapshot = auth.state = { user: { role: 'USER' }, isAuthenticated: true, isLoading: false };
    listeners.forEach((l) => l());
  });
  return {
    useAuth: () => {
      const current = useSyncExternalStore(
        (l) => (listeners.add(l), () => listeners.delete(l)),
        () => (snapshot === auth.state ? snapshot : (snapshot = auth.state)),
      );
      return { ...current, refreshUser: auth.refreshUser };
    },
  };
});

const api = vi.hoisted(() => ({
  loginBegin: vi.fn(),
  loginComplete: vi.fn(),
  registerBegin: vi.fn(),
  registerComplete: vi.fn(),
}));
vi.mock('@/features/auth/services/auth.service.v2', () => ({ authServiceV2: api }));
vi.mock('@/features/auth/services/auth.service', () => ({ authService: {} }));
vi.mock('@/components/security/TurnstileWidget', async () => {
  const { useEffect } = await import('react');
  return {
    TurnstileWidget: ({ onTokenChange }: { onTokenChange: (token: string) => void }) => {
      useEffect(() => {
        onTokenChange('test-turnstile-token');
      }, [onTokenChange]);
      return null;
    },
  };
});

import { SignInContent } from '@/app/(auth)/login/SignInContent';
import { RegisterContent } from '@/app/(auth)/register/RegisterContent';
import { sessionStore } from '@/lib/store/sessionStore';

const EMAIL = 'user@example.com';
const COMPLETED = { identity_id: 'i1', session_id: 's1', access_token: 't' };
const EXPIRED = 'expired=true&redirect=%2Ftargets';

beforeEach(() => {
  auth.state = { user: null, isAuthenticated: false, isLoading: false };
  nav.query = '';
  nav.replace.mockClear();
  sessionStore.clear();
  api.loginBegin.mockImplementation(async (email: string) => {
    sessionStore.setPending({ verification_id: 'v1', email, kind: 'login' });
    return { decision: 'otp', otp: { verification_id: 'v1', expires_in: 600, masked_email: 'u@x' } };
  });
  api.registerBegin.mockImplementation(async (_type: string, email: string) => {
    sessionStore.setPending({ verification_id: 'v1', email, kind: 'register' });
    return { verification_id: 'v1', expires_in: 600, masked_email: 'u@x' };
  });
  api.loginComplete.mockResolvedValue(COMPLETED);
  api.registerComplete.mockResolvedValue(COMPLETED);
});

const typeCode = () =>
  '123456'.split('').forEach((d, i) =>
    fireEvent.change(screen.getByLabelText(`Digit ${i + 1} of 6`), { target: { value: d } }),
  );

async function signIn() {
  render(<SignInContent />);
  fireEvent.change(screen.getByPlaceholderText('name@company.com'), { target: { value: EMAIL } });
  fireEvent.click(screen.getByRole('button', { name: /continue with email/i }));
  await screen.findByLabelText('Digit 1 of 6');
  typeCode();
}

async function register() {
  render(<RegisterContent />);
  fireEvent.change(screen.getByPlaceholderText('name@company.com'), { target: { value: EMAIL } });
  fireEvent.click(screen.getByRole('button', { name: /^continue$/i }));
  await screen.findByLabelText('Digit 1 of 6');
  fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: 'Test' } });
  fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: 'User' } });
  typeCode();
}

interface AuthFlowCase {
  page: string;
  submit: () => Promise<void>;
  Page: ComponentType;
}

describe.each<AuthFlowCase>([
  { page: 'sign in', submit: signIn, Page: SignInContent },
  { page: 'register', submit: register, Page: RegisterContent },
])('$page with ?expired=true', ({ submit, Page }: AuthFlowCase) => {
  it('redirects to the redirect target after a correct code', async () => {
    nav.query = EXPIRED;
    await submit();
    await waitFor(() => expect(nav.replace).toHaveBeenCalledWith('/targets'));
  });

  it('shows the form and does not bounce while a stale user is still in memory', () => {
    nav.query = EXPIRED;
    auth.state = { user: { role: 'USER' }, isAuthenticated: true, isLoading: false };
    render(<Page />);
    expect(screen.getByText('Session expired')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('name@company.com')).toBeInTheDocument();
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it('keeps the normal redirect without the flag', async () => {
    nav.query = 'redirect=%2Ftargets';
    await submit();
    await waitFor(() => expect(nav.replace).toHaveBeenCalledWith('/targets'));
  });
});
