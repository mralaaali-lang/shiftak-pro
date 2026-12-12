import type { Migration } from "./migrations";
import { runMigrations } from "./migrations";

const LEGACY_PREFIX = "shiftak_";
const NEW_PREFIX = "dh_";

function migratePrefixes(): void {
  const keysToMigrate = Object.keys(localStorage).filter(
    (k) => k.startsWith(LEGACY_PREFIX),
  );

  for (const oldKey of keysToMigrate) {
    const suffix = oldKey.slice(LEGACY_PREFIX.length);
    const newKey = NEW_PREFIX + suffix;
    if (!localStorage.getItem(newKey)) {
      const val = localStorage.getItem(oldKey);
      if (val !== null) {
        localStorage.setItem(newKey, val);
        localStorage.removeItem(oldKey);
      }
    }
  }
}

export const migrations: Migration[] = [
  {
    id: "001-migrate-prefix",
    description: "ترحيل مفاتيح التخزين من shiftak_ إلى dh_",
    up: () => migratePrefixes(),
  },
  {
    id: "002-migrate-sync-channel",
    description: "ترحيل قناة المزامنة من shiftak_auth_sync إلى dh_auth_sync",
    up: () => {
      const oldChannel = "shiftak_auth_sync";
      const newChannel = "dh_auth_sync";
      try {
        const bc = new BroadcastChannel(oldChannel);
        bc.close();
      } catch {

      }
      try {
        const bc = new BroadcastChannel(newChannel);
        bc.close();
      } catch {

      }
    },
  },
  {
    id: "003-migrate-log-level-key",
    description: "ترحيل مفتاح مستوى التسجيل",
    up: () => {
      const oldKey = "shiftak_loglevel";
      const newKey = "dh_loglevel";
      const val = localStorage.getItem(oldKey);
      if (val !== null) {
        try { localStorage.setItem(newKey, val); } catch { /* ignore */ }
      }
    },
  },
];
