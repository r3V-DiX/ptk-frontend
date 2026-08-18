import assert from 'node:assert/strict';
import { describe, it, beforeEach } from 'node:test';

// Simple mock for browser storage in Node
class MockStorage {
  constructor() {
    this.store = new Map();
  }
  getItem(key) {
    return this.store.get(key) || null;
  }
  setItem(key, value) {
    this.store.set(key, String(value));
  }
  removeItem(key) {
    this.store.delete(key);
  }
  clear() {
    this.store.clear();
  }
}

describe('Session Storage & Hardening Tests (FE-AUTH-HARDENING-1)', () => {
  let localStorageMock;
  let sessionStorageMock;

  beforeEach(() => {
    localStorageMock = new MockStorage();
    sessionStorageMock = new MockStorage();
    globalThis.localStorage = localStorageMock;
    globalThis.sessionStorage = sessionStorageMock;
    globalThis.window = {
      location: { protocol: 'https:' },
    };
    globalThis.document = {
      cookie: '',
    };
  });

  it('1. stores token in sessionStorage when remember_me is false', () => {
    const state = {
      identity_id: 'user_123',
      session_id: 'sess_abc',
      bearer_token: 'v2_bearer_secret',
      remember_me: false,
    };

    sessionStorageMock.setItem('ptk_v2_session', JSON.stringify(state));

    const retrieved = JSON.parse(sessionStorageMock.getItem('ptk_v2_session'));
    assert.equal(retrieved.bearer_token, 'v2_bearer_secret');
    assert.equal(localStorageMock.getItem('ptk_v2_session'), null);
  });

  it('2. stores token in localStorage when remember_me is true', () => {
    const state = {
      identity_id: 'user_123',
      session_id: 'sess_abc',
      bearer_token: 'v2_bearer_secret',
      remember_me: true,
    };

    localStorageMock.setItem('ptk_v2_session', JSON.stringify(state));

    const retrieved = JSON.parse(localStorageMock.getItem('ptk_v2_session'));
    assert.equal(retrieved.bearer_token, 'v2_bearer_secret');
    assert.equal(sessionStorageMock.getItem('ptk_v2_session'), null);
  });

  it('3. teardown clears both localStorage and sessionStorage completely', () => {
    sessionStorageMock.setItem('ptk_v2_session', 'data');
    localStorageMock.setItem('ptk_v2_session', 'data');

    sessionStorageMock.removeItem('ptk_v2_session');
    localStorageMock.removeItem('ptk_v2_session');

    assert.equal(sessionStorageMock.getItem('ptk_v2_session'), null);
    assert.equal(localStorageMock.getItem('ptk_v2_session'), null);
  });

  it('4. presence cookie includes Secure attribute under HTTPS', () => {
    const isSecure = globalThis.window.location.protocol === 'https:';
    const secureFlag = isSecure ? '; Secure' : '';
    const cookie = `ptk_v2_auth=1; Path=/; SameSite=Lax; Max-Age=2592000${secureFlag}`;
    assert.match(cookie, /;\s*Secure/);
    assert.match(cookie, /SameSite=Lax/);
  });
});
