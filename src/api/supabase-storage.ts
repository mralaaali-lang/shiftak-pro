import { getSupabaseClient, isSupabaseConfigured } from "../lib/supabaseClient";
import { getItem, setItem } from "../services/storage.service";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getStorageBackend } from "../lib/storage-backend";
import { logger } from "../lib/logger";
import { safeJsonParse, safeJsonStringify } from "../lib/safe-json";

const PREFIX = "dh_";
const VERSION_STORE_KEY = PREFIX + "ver";

function getLocalVersion(key: string): number {
  const store = safeJsonParse<Record<string, number>>(localStorage.getItem(VERSION_STORE_KEY), {});
  return store[key] || 0;
}

function setLocalVersion(key: string, version: number): void {
  const store = safeJsonParse<Record<string, number>>(localStorage.getItem(VERSION_STORE_KEY), {});
  if (version > (store[key] || 0)) {
    store[key] = version;
    localStorage.setItem(VERSION_STORE_KEY, safeJsonStringify(store));
  }
}
export function incrementLocalVersion(key: string): number {
  const v = getLocalVersion(key) + 1;
  setLocalVersion(key, v);
  return v;
}

interface FieldMapping {
  table: string;
  fields: Record<string, string>;
  conflictColumn: string;
  userIdColumn?: string;
  selectFilter?: Record<string, unknown>;
  orderColumn?: string;
  orderAsc?: boolean;
  isArray: boolean;
  selectBeforeInsert: boolean;
  deleteBeforeSync?: boolean;
}

const TABLE_MAPPINGS: Record<string, FieldMapping> = {
  user: {
    table: "profiles", isArray: false, selectBeforeInsert: false, conflictColumn: "id",
    userIdColumn: undefined,
    fields: { fullName: "full_name", email: "email", phone: "phone", profileImage: "profile_image" },
  },
  vehicle: {
    table: "vehicles", isArray: false, selectBeforeInsert: true, conflictColumn: "id",
    userIdColumn: "user_id",
    fields: { type: "type", brand: "brand", model: "model", year: "year", plateNumber: "plate_number" },
  },
  health: {
    table: "vehicle_health", isArray: false, selectBeforeInsert: true, conflictColumn: "id",
    userIdColumn: "user_id",
    fields: { currentOdometer: "current_odometer", lastOilChangeOdometer: "last_oil_change_odometer", lastFuelOdometer: "last_fuel_odometer", tiresStatus: "tires_status", brakesStatus: "brakes_status", lastFuelLiters: "last_fuel_liters", lastFuelCost: "last_fuel_cost", fuelPercentage: "fuel_percentage" },
  },
  shift: {
    table: "shifts", isArray: false, selectBeforeInsert: true, conflictColumn: "id",
    userIdColumn: "user_id", selectFilter: { is_active: true },
    fields: { isActive: "is_active", startOdometer: "start_odometer", startCash: "start_cash", appId: "app_id", startedAt: "started_at" },
  },
  shifts: {
    table: "shifts", isArray: true, selectBeforeInsert: false, conflictColumn: "id", deleteBeforeSync: true,
    userIdColumn: "user_id", orderColumn: "date", orderAsc: false,
    fields: { id: "id", date: "date", ordersCount: "orders_count", totalEarnings: "total_earnings", drivenKm: "driven_km" },
    selectFilter: { is_active: false },
  },
  rides: {
    table: "rides", isArray: true, selectBeforeInsert: false, conflictColumn: "id", deleteBeforeSync: true,
    userIdColumn: "user_id", orderColumn: "ride_timestamp", orderAsc: false,
    fields: { id: "id", platform: "platform", timestamp: "ride_timestamp", distanceKM: "distance_km", fareEGP: "fare_egp", paymentMethod: "payment_method" },
  },
  expenses: {
    table: "expenses", isArray: true, selectBeforeInsert: false, conflictColumn: "id",
    userIdColumn: "user_id", orderColumn: "expense_date", orderAsc: false,
    fields: { id: "id", timestamp: "expense_date", category: "category", amount: "amount", description: "description" },
  },
  maintenance: {
    table: "maintenance_logs", isArray: true, selectBeforeInsert: false, conflictColumn: "id",
    userIdColumn: "user_id", orderColumn: "logged_at", orderAsc: false,
    fields: { id: "id", type: "type", timestamp: "logged_at", odometerReading: "odometer_reading", cost: "cost", detail: "detail", liters: "liters" },
  },
  notifications: {
    table: "notifications", isArray: true, selectBeforeInsert: false, conflictColumn: "id",
    userIdColumn: "user_id", orderColumn: "created_at", orderAsc: false,
    fields: { id: "id", type: "type", message: "message", timestamp: "created_at", dismissed: "dismissed" },
  },
  userSubscription: {
    table: "user_subscriptions", isArray: false, selectBeforeInsert: true, conflictColumn: "id",
    userIdColumn: "user_id",
    fields: { planId: "plan_id", status: "status", startDate: "start_date", endDate: "end_date", paymentMethod: "payment_method", lastPaymentDate: "last_payment_date" },
  },
  subscribers: {
    table: "subscribers", isArray: true, selectBeforeInsert: false, conflictColumn: "id", 
    orderColumn: "registered_at", orderAsc: false,
    fields: { id: "id", phone: "phone", email: "email", fullName: "full_name", isActivated: "is_activated", registeredAt: "registered_at", lastLogin: "last_login", totalEarnings: "total_earnings", role: "role", vehicleType: "vehicle_type", subscriptionStart: "subscription_start", subscriptionEnd: "subscription_end" },
  },
  subscriptionPlans: {
    table: "subscription_plans", isArray: false, selectBeforeInsert: false, conflictColumn: "id",
    fields: { id: "id", name: "name", nameAr: "name_ar", price: "price", currency: "currency", maxShiftsPerDay: "max_shifts_per_day", maxShiftsPerMonth: "max_shifts_per_month", features: "features", premium: "premium", popular: "popular" },
  },
  paymentTransactions: {
    table: "payment_transactions", isArray: true, selectBeforeInsert: false, conflictColumn: "id",
    userIdColumn: "user_id", orderColumn: "tx_timestamp", orderAsc: false,
    fields: { id: "id", userId: "user_id", planId: "plan_id", amount: "amount", currency: "currency", method: "method", status: "status", gateway: "gateway", gatewayReference: "gateway_reference", timestamp: "tx_timestamp" },
  },
  adminAuditLog: {
    table: "admin_audit_log", isArray: true, selectBeforeInsert: false, conflictColumn: "id",
    userIdColumn: "admin_id",
    fields: { id: "id", adminId: "admin_id", action: "action", targetId: "target_id", details: "details", timestamp: "timestamp" },
  },
  pushToken: {
    table: "profiles", isArray: false, selectBeforeInsert: false, conflictColumn: "id",
    userIdColumn: "id",
    fields: { token: "push_token" },
  },
  subscriptionRequests: {
    table: "subscription_requests", isArray: true, selectBeforeInsert: false, conflictColumn: "id",
    userIdColumn: "user_id", orderColumn: "created_at", orderAsc: false,
    fields: { id: "id", userId: "user_id", userFullName: "user_full_name", userPhone: "user_phone", walletNumber: "wallet_number", screenshotDataUrl: "screenshot_url", planId: "plan_id", planName: "plan_name", amount: "amount", currency: "currency", status: "status", createdAt: "created_at", reviewedAt: "reviewed_at" },
  },
  changeRequests: {
    table: "change_requests", isArray: true, selectBeforeInsert: false, conflictColumn: "id",
    userIdColumn: "subscriber_id", orderColumn: "requested_at", orderAsc: false,
    fields: { id: "id", subscriberId: "subscriber_id", requestedAt: "requested_at", reviewedAt: "reviewed_at", oldData: "old_data", newData: "new_data", status: "status" },
  },
};

let _userId: string | null = null;

export function setSyncUser(id: string | null) {
  _userId = id;
}

export function getSyncUserId(): string | null {
  return _userId;
}

export function isSyncOnline(): boolean {
  return isSupabaseConfigured() && !!_userId && (typeof navigator === "undefined" || navigator.onLine);
}

async function getClient(): Promise<SupabaseClient | null> {
  if (!isSyncOnline()) return null;
  return getSupabaseClient();
}

const PENDING_KEY = PREFIX + "sync_pending";

function getPendingOps(): string[] {
  return safeJsonParse<string[]>(localStorage.getItem(PENDING_KEY), []);
}

function addPendingOp(key: string) {
  const ops = getPendingOps();
  if (!ops.includes(key)) {
    ops.push(key);
    localStorage.setItem(PENDING_KEY, JSON.stringify(ops));
  }
}

function removePendingOp(key: string) {
  const ops = getPendingOps().filter((o) => o !== key);
  localStorage.setItem(PENDING_KEY, JSON.stringify(ops));
}

export function getPendingSyncKeys(): string[] {
  return getPendingOps();
}

export async function flushPendingSync(): Promise<void> {
  const ops = getPendingOps();
  for (const key of ops) {
    try {
      const data = getItem<unknown>(key, undefined);
      if (data !== undefined) {
        await pushToCloud(key, data);
      }
      removePendingOp(key);
    } catch (err) {
      logger.error("flushPendingSync", `Failed to sync key "${key}"`, err);
    }
  }
}

function toDbRecord(key: string, data: unknown, userId: string, version: number): Record<string, unknown> {
  const mapping = TABLE_MAPPINGS[key];
  if (!mapping || typeof data !== "object" || data === null) return {};
  const record: Record<string, unknown> = { sync_version: version };
  if (mapping.userIdColumn) record[mapping.userIdColumn] = userId;
  for (const [localField, dbColumn] of Object.entries(mapping.fields)) {
    const val = (data as Record<string, unknown>)[localField];
    if (val !== undefined) {
      record[dbColumn] = localField === "startedAt" && typeof val === "number"
        ? new Date(val).toISOString() : val;
    }
  }
  return record;
}

function fromDbRecord(key: string, dbRecord: Record<string, unknown>): Record<string, unknown> {
  const mapping = TABLE_MAPPINGS[key];
  if (!mapping) return {};
  const result: Record<string, unknown> = {};
  for (const [localField, dbColumn] of Object.entries(mapping.fields)) {
    const val = dbRecord[dbColumn];
    if (val !== undefined) result[localField] = val;
  }
  if (dbRecord.sync_version !== undefined) result.sync_version = dbRecord.sync_version;
  return result;
}

async function pushToCloud(key: string, data: unknown): Promise<void> {
  const sb = await getClient();
  if (!sb) return;
  const mapping = TABLE_MAPPINGS[key];
  if (!mapping) return;
  const userId = getSyncUserId();
  if (!userId) return;
  const ver = getLocalVersion(key);

  try {
    if (mapping.selectBeforeInsert) {
      if (!mapping.userIdColumn) return;
      const filter: Record<string, unknown> = { [mapping.userIdColumn]: userId };
      if (mapping.selectFilter) Object.assign(filter, mapping.selectFilter);
      if (key === "shift" && typeof data === "object" && data !== null && (data as Record<string, unknown>).isActive === false) {
        filter["is_active"] = true;
      }
      let query = sb.from(mapping.table).select(mapping.conflictColumn);
      for (const [col, val] of Object.entries(filter)) query = query.eq(col, val);
      if (mapping.orderColumn) query = query.order(mapping.orderColumn, { ascending: mapping.orderAsc ?? true }).limit(1);
      const existing = await query.maybeSingle();
      const record = toDbRecord(key, data, userId, ver);
      if (existing.data) {
        const col = mapping.conflictColumn;
        await sb.from(mapping.table).update(record).eq(col, (existing.data as unknown as Record<string, unknown>)[col]);
      } else {
        if (key === "shift") record["date"] = new Date().toISOString().split("T")[0];
        await sb.from(mapping.table).insert(record);
      }
    } else if (mapping.isArray && Array.isArray(data)) {
      // P0: Safer sync — upsert first, then delete IDs not in local list.
      // This avoids data loss: if upsert fails, old records remain intact.
      const records = data.map((item: unknown) => toDbRecord(key, item, userId, ver));

      if (mapping.deleteBeforeSync && mapping.userIdColumn) {
        // Phase 1: Upsert local data (inserts new, updates existing)
        const { error: upsertError } = await sb.from(mapping.table).upsert(records, { onConflict: mapping.conflictColumn });
        if (upsertError) {
          logger.error("pushToCloud", `Upsert failed for "${key}"`, upsertError);
          addPendingOp(key);
          return;
        }
        // Phase 2: Delete IDs that exist in cloud but not in local set
        const localIds = new Set(data.map((item: Record<string, unknown>) => item.id as string).filter(Boolean));
        if (localIds.size > 0) {
          let delQuery = sb.from(mapping.table).delete().not("id", "in", `(${[...localIds].join(",")})`);
          if (mapping.selectFilter) {
            for (const [col, val] of Object.entries(mapping.selectFilter)) delQuery = delQuery.eq(col, val);
          }
          const filter: Record<string, unknown> = { [mapping.userIdColumn]: userId };
          if (mapping.selectFilter) Object.assign(filter, mapping.selectFilter);
          for (const [col, val] of Object.entries(filter)) delQuery = delQuery.eq(col, val);
          const { error: delError } = await delQuery;
          if (delError) logger.warn("pushToCloud", `Cleanup delete failed for "${key}"`, delError);
        }
      } else {
        await sb.from(mapping.table).upsert(records, { onConflict: mapping.conflictColumn });
      }
    } else if (typeof data === "object" && data !== null) {
      const record = toDbRecord(key, data, userId, ver);
      if (key === "user") record["id"] = userId;
      await sb.from(mapping.table).upsert(record, { onConflict: mapping.conflictColumn });
    }
  } catch (err) {
    logger.error("pushToCloud", `Failed to push "${key}"`, err);
    addPendingOp(key);
  }
}

async function getCloudVersion(key: string): Promise<number> {
  const sb = await getClient();
  if (!sb) return 0;
  const mapping = TABLE_MAPPINGS[key];
  if (!mapping) return 0;
  const userId = getSyncUserId();
  if (!userId) return 0;
  try {
    const col = mapping.userIdColumn || "id";
    const { data } = await sb.from(mapping.table)
      .select("sync_version")
      .eq(col, userId)
      .order("sync_version", { ascending: false })
      .limit(1);
    if (data?.length) return (data[0] as Record<string, unknown>).sync_version as number || 0;
  } catch (err) {
    logger.error("getCloudVersion", `Failed for "${key}"`, err);
  }
  return 0;
}

async function pullFromCloud(key: string): Promise<unknown> {
  const sb = await getClient();
  if (!sb) return null;
  const mapping = TABLE_MAPPINGS[key];
  if (!mapping) return null;
  const userId = getSyncUserId();
  if (!userId) return null;

  try {
    if (key === "shift") {
      if (!mapping.userIdColumn || !mapping.selectFilter) return null;
      let query = sb.from(mapping.table).select("*").eq(mapping.userIdColumn, userId);
      for (const [col, val] of Object.entries(mapping.selectFilter)) query = query.eq(col, val);
      const { data } = await query.maybeSingle();
      if (data) {
        const record = fromDbRecord(key, data as Record<string, unknown>);
        record.isActive = true;
        record.startedAt = new Date((data as Record<string, unknown>).started_at as string).getTime();
        return record;
      }
      return { isActive: false, startOdometer: 0, startCash: 0, appId: "", startedAt: 0 };
    }

    if (mapping.userIdColumn) {
      let query = sb.from(mapping.table).select("*").eq(mapping.userIdColumn, userId);
      if (mapping.selectFilter) {
        for (const [col, val] of Object.entries(mapping.selectFilter)) query = query.eq(col, val);
      }
      if (mapping.orderColumn) {
        query = query.order(mapping.orderColumn, { ascending: mapping.orderAsc ?? true });
      }
      if (!mapping.isArray) {
        if (key === "user") {
          const { data } = await query.single();
          return data ? fromDbRecord(key, data as Record<string, unknown>) : null;
        }
        if (mapping.selectBeforeInsert) {
          const { data } = await query.limit(1).maybeSingle();
          return data ? fromDbRecord(key, data as Record<string, unknown>) : null;
        }
        return null;
      }
      const { data } = await query;
      return data ? (data as Record<string, unknown>[]).map((r) => fromDbRecord(key, r)) : null;
    }

    return null;
  } catch (err) {
    logger.error("pullFromCloud", `Failed for "${key}"`, err);
    return null;
  }
}

export async function syncToCloud(key: string, data: unknown): Promise<void> {
  if (!isSyncOnline()) {
    addPendingOp(key);
    return;
  }
  try {
    await pushToCloud(key, data);
    removePendingOp(key);
  } catch (err) {
    logger.error("syncToCloud", `Failed for "${key}"`, err);
    addPendingOp(key);
  }
}

export async function syncFromCloud<T>(key: string, fallback: T): Promise<T | null> {
  if (!isSyncOnline()) return null;
  const cloudVer = await getCloudVersion(key);
  const localVer = getLocalVersion(key);
  if (cloudVer > 0 && cloudVer <= localVer) return null;
  const data = await pullFromCloud(key);
  if (data !== null) {
    setItem(key, data);
    if (cloudVer > 0) setLocalVersion(key, cloudVer);
    return data as T;
  }
  return null;
}

export async function fullCloudRestore(userId: string): Promise<void> {
  setSyncUser(userId);
  const keys = Object.keys(TABLE_MAPPINGS);
  const results = await Promise.allSettled(keys.map((key) => pullFromCloud(key)));
  for (let i = 0; i < keys.length; i++) {
    const result = results[i];
    if (result.status === "fulfilled" && result.value !== null) {
      setItem(keys[i], result.value);
    } else if (result.status === "rejected") {
      logger.error("fullCloudRestore", `Failed for "${keys[i]}"`, result.reason);
    }
  }
}
