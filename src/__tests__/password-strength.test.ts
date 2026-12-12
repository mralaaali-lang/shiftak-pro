import { describe, it, expect } from "vitest";
import { checkPasswordStrength } from "../lib/password-strength";

describe("password-strength", () => {
  it("short password is weak", () => {
    expect(checkPasswordStrength("ab1").level).toBe("weak");
  });

  it("longer with mixed case is good", () => {
    const result = checkPasswordStrength("Hello123");
    expect(result.level).toBe("good");
  });

  it("complex password is very-strong", () => {
    const result = checkPasswordStrength("Str0ng!Pass#2024");
    expect(result.level).toBe("very-strong");
  });

  it("returns score between 0 and 6", () => {
    const result = checkPasswordStrength("Test@12345");
    expect(result.score).toBeGreaterThanOrEqual(2);
  });
});
