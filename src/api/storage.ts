import { getItem, setItem } from "../services/storage.service";
import { isSupabaseConfigured, getSupabaseClient } from "../lib/supabaseClient";
import { syncToCloud, syncFromCloud, setSyncUser, getSyncUserId, flushPendingSync, incrementLocalVersion } from "./supabase-storage";
import { SUBSCRIPTION_PLANS } from "../context/types";
import { getStorageBackend } from "../lib/storage-backend";
import { logger } from "../lib/logger";

const CURRENT_VERSION = 8;

export const seedDefaults = () => {
  const savedVersion = getItem("seed_version", 0);
  if (savedVersion >= CURRENT_VERSION) return;
  if (savedVersion === 0 && getItem("user", null)) return;

  const writeIfMissing = <T>(key: string, value: T) => {
    if (getItem(key, null) === null) setItem(key, value);
  };

  writeIfMissing("user", { fullName: "مستخدم جديد", email: "", phone: "", profileImage: "" });
  writeIfMissing("vehicle", { type: "car", brand: "", model: "", year: "2022", plateNumber: "" });
  writeIfMissing("health", { currentOdometer: 0, lastOilChangeOdometer: 0, lastFuelOdometer: 0, tiresStatus: "good", brakesStatus: "good", lastFuelLiters: 0, lastFuelCost: 0, fuelPercentage: 0 });
  writeIfMissing("shift", { isActive: false, startOdometer: 0, startCash: 0, appId: "", startedAt: 0 });
  writeIfMissing("rides", []);
  writeIfMissing("shifts", []);
  writeIfMissing("dailyEarnings", { total: 0, cash: 0, wallet: 0, tripsCount: 0 });
  // Demo data only in dev mode, no super-admin credentials
  if (import.meta.env.DEV && getItem("subscribers", null) === null) {
    console.info("[Storage] DEV mode: skipping seed subscribers — create via UI");
  }
  writeIfMissing("isOnboarded", false);
  writeIfMissing("auth", false);
  writeIfMissing("changeRequests", []);
  writeIfMissing("maintenance", []);
  writeIfMissing("expenses", []);
  writeIfMissing("notifications", []);
  writeIfMissing("paymentTransactions", []);
  writeIfMissing("subscriptionPlans", SUBSCRIPTION_PLANS);
  writeIfMissing("userSubscription", {
    planId: "free",
    status: "active",
    startDate: new Date().toISOString(),
    endDate: new Date(Date.now() + 86400000 * 365).toISOString(),
  });

  setItem("seed_version", CURRENT_VERSION);
};

export function isCloudSyncActive(): boolean {
  return isSupabaseConfigured() && !!getSyncUserId();
}

export async function getStore<T>(key: string, fallback: T): Promise<T> {
  return getItem<T>(key, fallback);
}

let _setStoreQueue: Promise<void> = Promise.resolve();

export async function setStore<T>(key: string, data: T): Promise<void> {
  const localData = data instanceof Date ? data.toISOString() as unknown as T : data;
  setItem(key, localData);
  incrementLocalVersion(key);
  if (isCloudSyncActive()) {
    const prev = _setStoreQueue;
    _setStoreQueue = prev.then(() => syncToCloud(key, localData));
    await _setStoreQueue;
  }
}

export async function hydrateFromCloud<T>(key: string, fallback: T): Promise<T> {
  const userId = getSyncUserId();
  if (!isCloudSyncActive() || !userId) return Promise.resolve(getItem<T>(key, fallback));
  try {
    const cloudData = await syncFromCloud<T>(key, fallback);
    if (cloudData !== null) {
      setItem(key, cloudData);
      return cloudData;
    }
  } catch (err) {
    logger.error("hydrateFromCloud", `Failed for "${key}"`, err);
  }
  return getItem<T>(key, fallback);
}

export async function initCloudSync(userId: string): Promise<void> {
  setSyncUser(userId);
  try {
    const sb = getSupabaseClient();
    if (!sb) return;

    const { data: { session } } = await sb.auth.getSession();
    if (session?.user) {
      await sb.auth.setSession({ access_token: session.access_token, refresh_token: session.refresh_token });
      setSyncUser(session.user.id);
      setItem("supabase_user_map", { localUserId: userId, supabaseUserId: session.user.id });
    }
    // P1: Removed anonymous user creation — was flooding auth.users with orphan records.
    // Sync only works with real authenticated sessions now.
    if (session?.user) {
      await flushPendingSync();
    }
  } catch (err) {
    logger.error("initCloudSync", "Init failed", err);
  }
}
let _retryInterval: ReturnType<typeof setInterval> | null = null;

export function startSyncRetry(): void {
  if (_retryInterval) return;
  _retryInterval = setInterval(async () => {
    if (isCloudSyncActive()) {
      try {
        await flushPendingSync();
      } catch (err) {
        logger.warn("startSyncRetry", "Flush failed", err);
      }
    }
  }, 30000);
}

export function stopSyncRetry(): void {
  if (_retryInterval) {
    clearInterval(_retryInterval);
    _retryInterval = null;
  }
}

export async function pullAllFromCloud(userId: string): Promise<void> {
  setSyncUser(userId);
  const keys = getStorageBackend().keys();
  await Promise.allSettled(keys.map(async (key) => {
    if (key === "seed_version" || key === "subscribers") return;
    const fallback = getItem<unknown>(key, undefined);
    if (fallback !== undefined) {
      await hydrateFromCloud(key, fallback);
    }
  }));
}
