import { useSyncExternalStore } from 'react';

/**
 * Holds the admin token typed in by the operator. It is NEVER compiled into the app: the person unlocks
 * admin mode by typing the token, which is kept only for this browser tab (sessionStorage, with an
 * in-memory fallback) and sent as an Authorization header on write requests.
 */
const KEY = 'jalraksh.admin.token';
let memoryToken = '';
const listeners = new Set<() => void>();

function readStored(): string {
  try {
    return window.sessionStorage.getItem(KEY) || memoryToken;
  } catch {
    return memoryToken;
  }
}

export function getAdminToken(): string {
  return readStored();
}

export function setAdminToken(token: string): void {
  memoryToken = token;
  try {
    if (token) window.sessionStorage.setItem(KEY, token);
    else window.sessionStorage.removeItem(KEY);
  } catch {
    // sessionStorage unavailable: memory fallback only
  }
  listeners.forEach((l) => l());
}

export function clearAdminToken(): void {
  setAdminToken('');
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** True once a token has been entered in this tab (it is validated against the server on unlock). */
export function useHasAdminToken(): boolean {
  return useSyncExternalStore(subscribe, () => Boolean(readStored()), () => false);
}
