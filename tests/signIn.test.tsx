import './helpers/domSetup';
import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider } from '../src/components/Auth/AuthProvider';
import { AuthError, type AuthChange, type AuthService, type AuthUser } from '../src/services/authService';
import { SignInView } from '../src/views/SignInView';

const USER: AuthUser = { id: 'u1', email: 'ops@example.org' };

function fakeService(opts: { configured?: boolean; user?: AuthUser | null; signIn?: (e: string, p: string) => Promise<AuthUser> } = {}) {
  const listeners = new Set<(c: AuthChange) => void>();
  const state = { subscribed: 0, unsubscribed: 0, signIns: [] as Array<[string, string]>, resets: [] as string[], updates: [] as string[] };
  const service: AuthService = {
    isConfigured: opts.configured ?? true,
    getUser: async () => opts.user ?? null,
    onAuthStateChange: (cb) => {
      state.subscribed++;
      listeners.add(cb);
      return () => {
        state.unsubscribed++;
        listeners.delete(cb);
      };
    },
    signInWithGoogle: async () => {},
    signIn: async (e, p) => {
      state.signIns.push([e, p]);
      return (opts.signIn ?? (async () => USER))(e, p);
    },
    sendPasswordReset: async (e) => {
      state.resets.push(e);
    },
    updatePassword: async (p) => {
      state.updates.push(p);
    },
    signOut: async () => {},
  };
  return { service, state, emit: (c: AuthChange) => listeners.forEach((l) => l(c)) };
}

function setup(service: AuthService) {
  const onAuthenticated = mock.fn();
  const utils = render(
    <AuthProvider service={service}>
      <SignInView onAuthenticated={onAuthenticated} />
    </AuthProvider>
  );
  return { onAuthenticated, ...utils };
}

const emailInput = () => screen.getByLabelText('Email address', { selector: 'input' }) as HTMLInputElement;
const passwordInput = () => screen.getByLabelText('Password', { selector: 'input' }) as HTMLInputElement;
const submit = () => screen.getByRole('button', { name: /^(Sign in|Signing in…)$/ }) as HTMLButtonElement;
// The form renders once the initial session check has finished.
const ready = () => screen.findByRole('button', { name: 'Sign in' });

afterEach(() => cleanup());

describe('SignInView', () => {
  it('shows inline errors for empty fields and does not call the service', async () => {
    const { service, state } = fakeService();
    setup(service);
    await ready();
    await userEvent.click(submit());
    assert.ok(await screen.findByText('Enter your email address.'));
    assert.ok(screen.getByText('Enter your password.'));
    assert.equal(emailInput().getAttribute('aria-invalid'), 'true');
    assert.ok(emailInput().getAttribute('aria-describedby'));
    assert.equal(state.signIns.length, 0);
  });

  it('rejects a malformed email address', async () => {
    const { service, state } = fakeService();
    setup(service);
    await ready();
    await userEvent.type(emailInput(), 'not-an-email');
    await userEvent.type(passwordInput(), 'secret123');
    await userEvent.click(submit());
    assert.ok(await screen.findByText('Enter a valid email address.'));
    assert.equal(state.signIns.length, 0);
  });

  it('toggles password visibility', async () => {
    const { service } = fakeService();
    setup(service);
    await ready();
    assert.equal(passwordInput().type, 'password');
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }));
    assert.equal(passwordInput().type, 'text');
    assert.equal(screen.getByRole('button', { name: 'Hide password' }).getAttribute('aria-pressed'), 'true');
  });

  it('disables controls while submitting and ignores duplicate submits', async () => {
    let resolve!: (u: AuthUser) => void;
    const pending = new Promise<AuthUser>((r) => (resolve = r));
    const { service, state } = fakeService({ signIn: () => pending });
    const { onAuthenticated } = setup(service);
    await ready();
    await userEvent.type(emailInput(), 'ops@example.org');
    await userEvent.type(passwordInput(), 'secret123');
    await userEvent.click(submit());
    await waitFor(() => assert.equal(submit().disabled, true));
    assert.equal(submit().textContent?.includes('Signing in…'), true);
    assert.equal(emailInput().disabled, true);
    assert.equal(passwordInput().disabled, true);
    await userEvent.click(submit()); // disabled: must not fire again
    assert.equal(state.signIns.length, 1);
    await act(async () => resolve(USER));
    await waitFor(() => assert.equal(onAuthenticated.mock.callCount(), 1));
  });

  it('signs in with a trimmed email and calls onAuthenticated once', async () => {
    const { service, state } = fakeService();
    const { onAuthenticated } = setup(service);
    await ready();
    await userEvent.type(emailInput(), '  ops@example.org ');
    await userEvent.type(passwordInput(), 'secret123');
    await userEvent.click(submit());
    await waitFor(() => assert.equal(onAuthenticated.mock.callCount(), 1));
    assert.deepEqual(state.signIns[0], ['ops@example.org', 'secret123']);
  });

  it('shows an alert banner for wrong credentials and re-enables the form', async () => {
    const { service } = fakeService({ signIn: async () => { throw new AuthError('Incorrect email or password.', 'invalid_credentials'); } });
    const { onAuthenticated } = setup(service);
    await ready();
    await userEvent.type(emailInput(), 'ops@example.org');
    await userEvent.type(passwordInput(), 'wrongpass');
    await userEvent.click(submit());
    const alert = await screen.findByRole('alert');
    assert.match(alert.textContent ?? '', /Incorrect email or password\./);
    await waitFor(() => assert.equal(submit().disabled, false));
    assert.equal(onAuthenticated.mock.callCount(), 0);
  });

  it('shows a network error banner', async () => {
    const { service } = fakeService({ signIn: async () => { throw new AuthError('Could not reach the sign-in service. Check your connection and try again.', 'network'); } });
    setup(service);
    await ready();
    await userEvent.type(emailInput(), 'ops@example.org');
    await userEvent.type(passwordInput(), 'secret123');
    await userEvent.click(submit());
    assert.match((await screen.findByRole('alert')).textContent ?? '', /Could not reach the sign-in service/);
  });

  it('redirects immediately when already authenticated', async () => {
    const { service, state } = fakeService({ user: USER });
    const { onAuthenticated } = setup(service);
    await waitFor(() => assert.equal(onAuthenticated.mock.callCount(), 1));
    assert.equal(state.signIns.length, 0);
  });

  it('unsubscribes from auth changes on unmount', async () => {
    const { service, state } = fakeService();
    const { unmount } = setup(service);
    await ready();
    assert.equal(state.subscribed, 1);
    unmount();
    assert.equal(state.unsubscribed, 1);
  });

  it('is disabled with an explanation when sign-in is not configured', async () => {
    const { service } = fakeService({ configured: false });
    setup(service);
    await ready();
    assert.match(screen.getByRole('status').textContent ?? '', /Account sign-in is not configured/);
    assert.equal(submit().disabled, true);
    assert.equal(emailInput().disabled, true);
  });

  it('supports forgot password with neutral confirmation wording', async () => {
    const { service, state } = fakeService();
    setup(service);
    await ready();
    await userEvent.click(screen.getByRole('button', { name: 'Forgot password?' }));
    assert.ok(await screen.findByRole('heading', { name: 'Reset your password' }));
    await userEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
    assert.ok(await screen.findByText('Enter your email address.'));
    await userEvent.type(emailInput(), 'ops@example.org');
    await userEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
    const status = await screen.findByText(/If an account exists for that address/);
    assert.ok(status);
    assert.deepEqual(state.resets, ['ops@example.org']);
  });

  it('handles a password-recovery session: validates, updates, then continues', async () => {
    const { service, state, emit } = fakeService();
    const { onAuthenticated } = setup(service);
    await ready();
    await act(async () => emit({ user: USER, event: 'password_recovery' }));
    assert.ok(await screen.findByRole('heading', { name: 'Set a new password' }));
    assert.equal(onAuthenticated.mock.callCount(), 0); // recovery session must not skip the form
    await userEvent.type(screen.getByLabelText('New password', { selector: 'input' }), 'longenough1');
    await userEvent.type(screen.getByLabelText('Confirm new password', { selector: 'input' }), 'different123');
    await userEvent.click(screen.getByRole('button', { name: 'Update password' }));
    assert.ok(await screen.findByText('Passwords do not match.'));
    await userEvent.clear(screen.getByLabelText('Confirm new password', { selector: 'input' }));
    await userEvent.type(screen.getByLabelText('Confirm new password', { selector: 'input' }), 'longenough1');
    await userEvent.click(screen.getByRole('button', { name: 'Update password' }));
    await waitFor(() => assert.equal(onAuthenticated.mock.callCount(), 1));
    assert.deepEqual(state.updates, ['longenough1']);
  });
});
