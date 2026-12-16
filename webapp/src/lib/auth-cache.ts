import { base64ToBytes, bytesToBase64, requireWebCrypto, toBufferSource } from './crypto';

const prefix = 'v1:';
const encoder = new TextEncoder();
let deviceKey: Promise<CryptoKey> | undefined;

async function openDeviceKey(): Promise<CryptoKey> {
  const candidate = await requireWebCrypto().subtle.generateKey(
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
  );
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('eowarden-auth', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('keys');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const read = db.transaction('keys', 'readonly').objectStore('keys').get('device');
      read.onerror = () => {
        db.close();
        reject(read.error);
      };
      read.onsuccess = () => {
        if (read.result) {
          db.close();
          resolve(read.result);
          return;
        }
        const tx = db.transaction('keys', 'readwrite');
        tx.objectStore('keys').add(candidate, 'device');
        tx.oncomplete = () => {
          db.close();
          resolve(candidate);
        };
        tx.onabort = () => {
          // Another tab may have won the first-write race.
          const retry = db.transaction('keys', 'readonly').objectStore('keys').get('device');
          retry.onsuccess = () => {
            db.close();
            if (retry.result) resolve(retry.result);
            else reject(tx.error);
          };
          retry.onerror = () => {
            db.close();
            reject(retry.error);
          };
        };
      };
    };
  });
}

async function encrypt(name: string, value: string): Promise<string> {
  const key = await (deviceKey ??= openDeviceKey());
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: encoder.encode(name) }, key, encoder.encode(value)
  );
  return prefix + bytesToBase64(iv) + ':' + bytesToBase64(new Uint8Array(encrypted));
}

async function decrypt(name: string, raw: string): Promise<string> {
  const key = await (deviceKey ??= openDeviceKey());
  const [iv, ciphertext] = raw.slice(prefix.length).split(':');
  const bytes = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: toBufferSource(base64ToBytes(iv)), additionalData: encoder.encode(name) },
    key, toBufferSource(base64ToBytes(ciphertext))
  );
  return new TextDecoder().decode(bytes);
}

// Hydrate before first render so lock and logout continue to update state synchronously.
export function createAuthCache<T>(name: string, parse: (raw: string) => T | null) {
  let value: T | null = null;
  let revision = 0;

  async function save(next: T | null): Promise<void> {
    value = next;
    const current = ++revision;
    let previous: string | null = null;
    try {
      if (next === null) {
        localStorage.removeItem(name);
        return;
      }
      previous = localStorage.getItem(name);
      const encrypted = await encrypt(name, typeof next === 'string' ? next : JSON.stringify(next));
      // A logout, newer save or change from another tab invalidates pending writes.
      if (revision === current && localStorage.getItem(name) === previous) {
        localStorage.setItem(name, encrypted);
      }
    } catch {
      console.warn('Could not persist encrypted authentication data. Using memory only.');
      if (previous && !previous.startsWith(prefix) && localStorage.getItem(name) === previous) {
        localStorage.removeItem(name);
      }
    }
  }

  async function restore(): Promise<void> {
    const current = ++revision;
    value = null;
    try {
      const raw = localStorage.getItem(name);
      if (!raw) return;
      if (!raw.startsWith(prefix)) {
        try {
          await save(parse(raw));
        } catch {
          localStorage.removeItem(name);
          console.warn('Could not migrate legacy authentication data.');
        }
        return;
      }
      const decoded = await decrypt(name, raw);
      if (revision === current && localStorage.getItem(name) === raw) value = parse(decoded);
    } catch {
      console.warn('Could not read cached authentication data.');
    }
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
      if (event.key === name || event.key === null) void restore();
    });
  }

  return { restore, read: () => value, save };
}
