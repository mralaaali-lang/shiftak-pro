import { describe, it, expect, beforeEach } from "vitest";
import { LocalStorageBackend, setStorageBackend, getStorageBackend } from "../lib/storage-backend";
import { getItem, setItem, removeItem } from "../services/storage.service";

const store: Record<string, string> = {};
const mockStorage: Record<string, unknown> = {
  getItem: (key: string) => store[key] ?? null,
  setItem: (key: string, value: string) => { store[key] = value; },
  removeItem: (key: string) => { delete store[key]; },
  clear: () => { Object.keys(store).forEach((k) => delete store[k]); },
  get length() { return Object.keys(store).length; },
  key: (i: number) => Object.keys(store)[i] ?? null,
};
// Reflect stored keys as own properties so Object.keys sees them
const storageProxy = new Proxy(mockStorage, {
  ownKeys: () => [...Object.getOwnPropertyNames(mockStorage), ...Object.keys(store)],
  getOwnPropertyDescriptor: (_target, prop) => {
    if (prop in store) return { configurable: true, enumerable: true, value: store[prop as string] };
    return Reflect.getOwnPropertyDescriptor(mockStorage, prop);
  },
  get: (_target, prop) => {
    if (typeof prop === "string" && prop in store) return store[prop];
    return (mockStorage as Record<string, unknown>)[prop as string];
  },
});

Object.defineProperty(globalThis, "localStorage", { value: storageProxy, writable: true });

describe("storage abstraction", () => {
  beforeEach(() => {
    Object.keys(store).forEach((k) => delete store[k]);
    setStorageBackend(new LocalStorageBackend());
  });

  it("uses LocalStorageBackend by default", () => {
    const backend = getStorageBackend();
    expect(backend).toBeInstanceOf(LocalStorageBackend);
  });

  it("reads/writes via backend", () => {
    const backend = getStorageBackend();
    backend.set("test", { foo: "bar" });
    expect(backend.get("test", null)).toEqual({ foo: "bar" });
  });

  it("returns fallback for missing key", () => {
    const backend = getStorageBackend();
    expect(backend.get("nope", 42)).toBe(42);
  });

  it("removes keys via backend", () => {
    const backend = getStorageBackend();
    backend.set("temp", "value");
    backend.remove("temp");
    expect(backend.get("temp", null)).toBeNull();
  });

  it("lists keys with prefix", () => {
    const backend = getStorageBackend();
    backend.set("a", 1);
    backend.set("b", 2);
    const keys = backend.keys();
    expect(keys).toContain("a");
    expect(keys).toContain("b");
  });
});

describe("storage service (wraps backend)", () => {
  beforeEach(() => {
    Object.keys(store).forEach((k) => delete store[k]);
  });

  it("getItem fallback", () => {
    expect(getItem("missing", "default")).toBe("default");
  });

  it("setItem + getItem roundtrip", () => {
    setItem("key1", { nested: [1, 2, 3] });
    expect(getItem("key1", null)).toEqual({ nested: [1, 2, 3] });
  });

  it("removeItem clears key", () => {
    setItem("temp", "data");
    removeItem("temp");
    expect(getItem("temp", null)).toBeNull();
  });

  it("uses dh_ prefix", () => {
    setItem("prefixed", "ok");
    expect(localStorage.getItem("dh_prefixed")).toBe('"ok"');
  });
});
