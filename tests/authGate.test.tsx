import './helpers/domSetup';
import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { AuthGate } from '../src/components/Auth/AuthGate';
import { AuthProvider } from '../src/components/Auth/AuthProvider';
import type { AuthChange, AuthService, AuthUser } from '../src/services/authService';

const USER: AuthUser = { id: 'u1', email: 'ops@example.org' };

function fake(opts: { configured?: boolean; user?: AuthUser | null; getUser?: () => Promise<AuthUser | null> } = {}) {
  const listeners = new Set<(c: AuthChange) => void>();
  const service: AuthService = {
    isConfigured: opts.configured ?? true,
    getUser: opts.getUser ?? (async () => opts.user ?? null),
    onAuthStateChange: (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    signInWithGoogle: async () => {},
    signIn: async () => USER,
    sendPasswordReset: async () => {},
    updatePassword: async () => {},
    signOut: async () => {},
  };
  return { service, emit: (c: AuthChange) => listeners.forEach((l) => l(c)) };
}

const mount = (service: AuthService) =>
  render(
    <AuthProvider service={service}>
      <AuthGate>
        <div>DASHBOARD</div>
      </AuthGate>
    </AuthProvider>
  );

afterEach(() => cleanup());

describe('AuthGate', () => {
  it('shows the sign-in screen (and no dashboard or operator panel) when signed out', async () => {
    mount(fake().service);
    assert.ok(await screen.findByRole('button', { name: 'Sign in' }));
    assert.ok(screen.getByText('Sign in to access the Hyderabad Lake Observatory dashboard.'));
    assert.equal(screen.queryByText(/stays viewable without signing in/), null);
    assert.equal(screen.queryByText('DASHBOARD'), null);
    assert.equal(screen.queryByText('Operator access'), null);
    assert.equal(screen.queryByText('Continue without signing in'), null);
  });

  it('renders the dashboard when signed in', async () => {
    mount(fake({ user: USER }).service);
    assert.ok(await screen.findByText('DASHBOARD'));
    assert.equal(screen.queryByRole('button', { name: 'Sign in' }), null);
  });

  it('shows a session check first, without flashing the dashboard or the form', async () => {
    let resolve!: (u: AuthUser | null) => void;
    mount(fake({ getUser: () => new Promise((r) => (resolve = r)) }).service);
    assert.ok(await screen.findByText('Checking your session…'));
    assert.equal(screen.queryByText('DASHBOARD'), null);
    await act(async () => resolve(USER));
    assert.ok(await screen.findByText('DASHBOARD'));
  });

  it('lets the dashboard in after a live sign-in event and back out on sign-out', async () => {
    const { service, emit } = fake();
    mount(service);
    await screen.findByRole('button', { name: 'Sign in' });
    await act(async () => emit({ user: USER, event: 'signed_in' }));
    assert.ok(await screen.findByText('DASHBOARD'));
    await act(async () => emit({ user: null, event: 'signed_out' }));
    await waitFor(() => assert.equal(screen.queryByText('DASHBOARD'), null));
    assert.ok(await screen.findByRole('button', { name: 'Sign in' }));
  });

  it('keeps the dashboard hidden during a password-recovery session', async () => {
    const { service, emit } = fake({ user: USER });
    mount(service);
    await screen.findByText('DASHBOARD');
    await act(async () => emit({ user: USER, event: 'password_recovery' }));
    assert.ok(await screen.findByRole('heading', { name: 'Set a new password' }));
    assert.equal(screen.queryByText('DASHBOARD'), null);
  });

  it('fails open when sign-in is not configured for the build', async () => {
    mount(fake({ configured: false }).service);
    assert.ok(await screen.findByText('DASHBOARD'));
  });
});
