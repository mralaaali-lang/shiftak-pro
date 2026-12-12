import { describe, it, expect, beforeEach, vi } from "vitest";
import { runMigrations } from "../lib/migrations";
import type { Migration } from "../lib/migrations";

const store = new Map<string, string>();

vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => store.set(k, v),
  removeItem: (k: string) => store.delete(k),
  key: (i: number) => [...store.keys()][i] ?? null,
  get length() { return store.size; },
  clear: () => store.clear(),
});

describe("migrations", () => {
  beforeEach(() => store.clear());

  it("runs pending migrations", async () => {
    const log: string[] = [];
    const mocks: Migration[] = [
      { id: "001-test", description: "test", up: () => { log.push("ran-001"); } },
      { id: "002-test", description: "test", up: () => { log.push("ran-002"); } },
    ];

    await runMigrations(mocks);
    expect(log).toEqual(["ran-001", "ran-002"]);
  });

  it("skips already applied migrations", async () => {
    const log: string[] = [];
    const mocks: Migration[] = [
      { id: "001-test", description: "test", up: () => { log.push("ran-001"); } },
    ];

    await runMigrations(mocks);
    await runMigrations(mocks);
    expect(log).toEqual(["ran-001"]);
  });
});
