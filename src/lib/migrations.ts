import { getStorageBackend } from "./storage-backend";
import { logger } from "./logger";

const MIGRATIONS_KEY = "_migrations";

export interface Migration {
  id: string;
  description: string;
  up: () => void | Promise<void>;
}

function getAppliedMigrations(): string[] {
  return getStorageBackend().get<string[]>(MIGRATIONS_KEY, []);
}

function markApplied(id: string): void {
  const applied = getAppliedMigrations();
  if (!applied.includes(id)) {
    applied.push(id);
    getStorageBackend().set(MIGRATIONS_KEY, applied);
  }
}

export async function runMigrations(migrations: Migration[]): Promise<void> {
  const applied = getAppliedMigrations();
  const pending = migrations.filter((m) => !applied.includes(m.id));

  if (pending.length === 0) return;

  for (const migration of pending) {
    try {
      await migration.up();
      markApplied(migration.id);
    } catch (err) {
      logger.error("runMigrations", `Migration ${migration.id} failed`, err);
      throw err;
    }
  }
}
