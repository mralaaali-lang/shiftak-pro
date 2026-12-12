import { describe, it, expect, beforeEach } from "vitest";

const store: Record<string, string> = {};
const mockStorage = {
  getItem: (key: string) => store[key] ?? null,
  setItem: (key: string, value: string) => { store[key] = value; },
  removeItem: (key: string) => { delete store[key]; },
  clear: () => { Object.keys(store).forEach((k) => delete store[k]); },
};

Object.defineProperty(globalThis, "localStorage", { value: mockStorage, writable: true });

import { getStore, setStore, seedDefaults } from "../api/storage";

describe("storage layer", () => {
  beforeEach(() => {
    Object.keys(store).forEach((k) => delete store[k]);
  });

  it("returns fallback for missing key", async () => {
    const val = await getStore("nonexistent", 42);
    expect(val).toBe(42);
  });

  it("persists and retrieves a value", async () => {
    await setStore("testKey", { a: 1, b: "hello" });
    const val = await getStore("testKey", null);
    expect(val).toEqual({ a: 1, b: "hello" });
  });

  it("localStorage reads/writes work correctly", () => {
    localStorage.setItem("dh_foo", JSON.stringify({ x: 10 }));
    const raw = localStorage.getItem("dh_foo");
    expect(JSON.parse(raw!)).toEqual({ x: 10 });
    localStorage.removeItem("dh_foo");
    expect(localStorage.getItem("dh_foo")).toBeNull();
  });

  it("seedDefaults writes default data", () => {
    seedDefaults();
    expect(localStorage.getItem("dh_user")).not.toBeNull();
    expect(localStorage.getItem("dh_vehicle")).not.toBeNull();
    expect(localStorage.getItem("dh_shift")).not.toBeNull();
    expect(localStorage.getItem("dh_isOnboarded")).not.toBeNull();
  });
});
