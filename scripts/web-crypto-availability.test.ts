import assert from 'node:assert/strict';
import test from 'node:test';

import { createAuthedFetch, registerAccount } from '../webapp/src/lib/api/auth';
import type { SessionState } from '../webapp/src/lib/types';
import {
  requireWebCrypto,
  WebCryptoUnavailableError,
} from '../webapp/src/lib/crypto';

const supportedCrypto = {
  subtle: {
    importKey: () => Promise.reject(new Error('not used by capability checks')),
  },
  getRandomValues: <T>(array: T): T => array,
} as unknown as Crypto;

function restoreGlobalProperty(name: string, descriptor: PropertyDescriptor | undefined): void {
  if (descriptor) {
    Object.defineProperty(globalThis, name, descriptor);
    return;
  }
  delete (globalThis as unknown as Record<string, unknown>)[name];
}

test('Web Crypto guard rejects insecure browser contexts', () => {
  assert.throws(
    () => requireWebCrypto({ crypto: supportedCrypto, isSecureContext: false }),
    WebCryptoUnavailableError
  );
});

test('Web Crypto guard rejects secure contexts without SubtleCrypto', () => {
  const cryptoWithoutSubtle = {
    getRandomValues: <T>(array: T): T => array,
  } as unknown as Crypto;

  assert.throws(
    () => requireWebCrypto({ crypto: cryptoWithoutSubtle, isSecureContext: true }),
    WebCryptoUnavailableError
  );
});

test('Web Crypto guard accepts a secure supported browser', () => {
  assert.equal(
    requireWebCrypto({ crypto: supportedCrypto, isSecureContext: true }),
    supportedCrypto
  );
});

test('a refresh response arriving after logout cannot restore the session', async (t) => {
  let session: SessionState | null = { email: 'user@example.test', accessToken: 'expired', authMode: 'web-cookie' };
  const request = createAuthedFetch(() => session, (next) => { session = next; });
  const fetchMock = t.mock.method(globalThis, 'fetch', async (url: string) => {
    if (url !== '/identity/connect/token') return new Response(null, { status: 401 });
    session = null;
    return Response.json({ access_token: 'refreshed', web_session: true });
  });

  const response = await request('/api/accounts/profile');
  assert.equal(response.status, 401);
  assert.equal(fetchMock.mock.callCount(), 2);
  assert.equal(session, null);
});

test('registration returns an actionable error without contacting the backend', async () => {
  const cryptoDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  const secureContextDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'isSecureContext');
  const fetchDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'fetch');
  let fetchCalled = false;

  Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
  Object.defineProperty(globalThis, 'isSecureContext', { value: false, configurable: true });
  Object.defineProperty(globalThis, 'fetch', {
    configurable: true,
    value: async () => {
      fetchCalled = true;
      return new Response(null, { status: 500 });
    },
  });

  try {
    const result = await registerAccount({
      email: 'first@example.test',
      name: 'First Admin',
      password: 'correct horse battery staple',
      fallbackIterations: 600_000,
    });

    assert.deepEqual(result, {
      ok: false,
      message: 'Secure browser cryptography is unavailable. Open eowarden over HTTPS in a supported browser.',
    });
    assert.equal(fetchCalled, false);
  } finally {
    restoreGlobalProperty('crypto', cryptoDescriptor);
    restoreGlobalProperty('isSecureContext', secureContextDescriptor);
    restoreGlobalProperty('fetch', fetchDescriptor);
  }
});
