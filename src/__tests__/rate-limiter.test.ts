import { describe, it, expect, beforeEach } from "vitest";
import { checkRateLimit, resetRateLimit, clearAllRateLimits } from "../lib/rate-limiter";

describe("rate-limiter", () => {
  beforeEach(() => clearAllRateLimits());

  it("allows first attempt", () => {
    const result = checkRateLimit("test");
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(4);
  });

  it("blocks after max attempts", () => {
    for (let i = 0; i < 5; i++) checkRateLimit("test");
    const result = checkRateLimit("test");
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
  });

  it("tracks different keys independently", () => {
    for (let i = 0; i < 5; i++) checkRateLimit("key-a");
    expect(checkRateLimit("key-a").allowed).toBe(false);
    expect(checkRateLimit("key-b").allowed).toBe(true);
  });

  it("resetRateLimit clears a key", () => {
    for (let i = 0; i < 5; i++) checkRateLimit("test");
    resetRateLimit("test");
    expect(checkRateLimit("test").allowed).toBe(true);
  });
});
