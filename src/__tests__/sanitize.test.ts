import { describe, it, expect, vi } from "vitest";

vi.mock("dompurify", () => ({
  default: { sanitize: (s: string) => s.replace(/<[^>]*>/g, "") },
}));

import { sanitizeInput, sanitizePhone, sanitizeEmail, sanitizeName } from "../lib/sanitize";

describe("sanitize", () => {
  it("sanitizeInput removes HTML tags", () => {
    expect(sanitizeInput("<script>alert('xss')</script>")).not.toContain("<script>");
    expect(sanitizeInput("<b>bold</b>")).toBe("bold");
  });

  it("sanitizePhone keeps only digits", () => {
    expect(sanitizePhone("012-345 6789")).toBe("0123456789");
  });

  it("sanitizePhone limits to 11 chars", () => {
    expect(sanitizePhone("0123456789012345")).toBe("01234567890");
  });

  it("sanitizeEmail lowercases and trims", () => {
    expect(sanitizeEmail(" Test@Example.COM ")).toBe("test@example.com");
  });

  it("sanitizeName removes HTML", () => {
    expect(sanitizeName("<h1>John</h1>")).toBe("John");
  });
});
