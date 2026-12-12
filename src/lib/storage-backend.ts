import { encrypt, decrypt } from "./crypto-utils";
import { safeJsonParse } from "./safe-json";

const PREFIX = "dh_";
const LEGACY_PREFIX = "shiftak_";

// Only keys that truly need encryption (auth tokens, credentials, mappings)
// NOT included: "user", "vehicle", "shift" — these are display-level data
// needed by offline.html which cannot decrypt. PII risk is low since the user
// themselves entered this data.
const SENSITIVE_KEYS = new Set([
  "auth", "currentUserId", "currentUserRole",
  "subscribers", "supabase_user_map", "push_token",
  "onboarding_draft",
]);

function legacyKey(key: string): string {
  return LEGACY_PREFIX + key;
}

function prefixedKey(key: string): string {
  return PREFIX + key;
}

export interface IStorageBackend {
  get<T>(key: string, fallback: T): T;
  set<T>(key: string, data: T): void;
  remove(key: string): void;
  keys(): string[];
}

export class LocalStorageBackend implements IStorageBackend {
  get<T>(key: string, fallback: T): T {
    try {
      const newKey = prefixedKey(key);
      let raw = localStorage.getItem(newKey);
      // Fallback to legacy prefix for backward compatibility
      if (!raw) {
        const oldKey = legacyKey(key);
        raw = localStorage.getItem(oldKey);
        if (raw) {
          // Migrate to new key on read
          try { localStorage.setItem(newKey, raw); localStorage.removeItem(oldKey); } catch { /* ignore */ }
        }
      }
      if (!raw) return fallback;
      const value = SENSITIVE_KEYS.has(key) ? decrypt(raw) : raw;
      return value ? safeJsonParse<T>(value, fallback) : fallback;
    } catch (e) {
      if (SENSITIVE_KEYS.has(key)) console.warn("storage-backend decrypt failed for", key, e);
      return fallback;
    }
  }

  set<T>(key: string, data: T): void {
    try {
      if (data === undefined) return this.remove(key);
      const raw = JSON.stringify(data);
      const value = SENSITIVE_KEYS.has(key) ? encrypt(raw) : raw;
      localStorage.setItem(prefixedKey(key), value);
    } catch (e) { console.warn("storage-backend setItem", key, e); }
  }

  remove(key: string): void {
    try {
      localStorage.removeItem(prefixedKey(key));
      localStorage.removeItem(legacyKey(key)); // clean both
    } catch (e) { console.warn("storage-backend removeItem", e); }
  }

  keys(): string[] {
    const allKeys = new Set<string>();
    for (const k of Object.keys(localStorage)) {
      if (k.startsWith(PREFIX)) allKeys.add(k.slice(PREFIX.length));
      if (k.startsWith(LEGACY_PREFIX)) allKeys.add(k.slice(LEGACY_PREFIX.length));
    }
    return Array.from(allKeys);
  }
}

let _backend: IStorageBackend = new LocalStorageBackend();

export function setStorageBackend(backend: IStorageBackend): void {
  _backend = backend;
}

export function getStorageBackend(): IStorageBackend {
  return _backend;
}
