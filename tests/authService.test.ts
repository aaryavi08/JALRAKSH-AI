import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AuthError, authService, mapAuthError } from '../src/services/authService.js';

describe('mapAuthError', () => {
  it('maps bad credentials without leaking upstream text', () => {
    const e = mapAuthError({ code: 'invalid_credentials', message: 'Invalid login credentials', status: 400 });
    assert.equal(e.code, 'invalid_credentials');
    assert.equal(e.message, 'Incorrect email or password.');
  });
  it('maps unconfirmed email, rate limits, weak passwords', () => {
    assert.equal(mapAuthError({ code: 'email_not_confirmed' }).code, 'email_not_confirmed');
    assert.equal(mapAuthError({ status: 429, message: 'x' }).code, 'rate_limited');
    assert.equal(mapAuthError({ code: 'weak_password' }).code, 'weak_password');
  });
  it('maps network failures and server errors', () => {
    assert.equal(mapAuthError(new TypeError('Failed to fetch')).code, 'network');
    assert.equal(mapAuthError({ name: 'AuthRetryableFetchError', status: 0 }).code, 'network');
    assert.equal(mapAuthError({ status: 503 }).code, 'network');
  });
  it('falls back to a generic message and passes AuthError through', () => {
    assert.equal(mapAuthError({ message: 'weird internal detail' }).message, 'Sign-in failed. Please try again.');
    const own = new AuthError('mine', 'unknown');
    assert.equal(mapAuthError(own), own);
  });
});

describe('env handling in Node', () => {
  it('does not throw when import.meta.env is undefined and reports "not configured"', () => {
    assert.equal(authService.isConfigured, false);
  });
});
