import { describe, it, expect } from "vitest";
import { z } from "zod";
import { validate, validateAsync, getFieldError } from "../lib/validation-middleware";

const testSchema = z.object({
  name: z.string().min(1, "الاسم مطلوب"),
  email: z.string().email("بريد غير صحيح"),
});

describe("validation-middleware", () => {
  it("returns success for valid data", () => {
    const result = validate(testSchema, { name: "John", email: "john@test.com" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("John");
    }
  });

  it("returns error for invalid data", () => {
    const result = validate(testSchema, { name: "", email: "bad" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.fields.name).toBe("الاسم مطلوب");
      expect(result.error.fields.email).toBe("بريد غير صحيح");
    }
  });

  it("getFieldError returns specific field error", () => {
    const result = validate(testSchema, { name: "", email: "bad" });
    if (!result.success) {
      expect(getFieldError(result.error, "name")).toBe("الاسم مطلوب");
    }
  });

  it("validateAsync works", async () => {
    const result = await validateAsync(testSchema, { name: "John", email: "john@test.com" });
    expect(result.success).toBe(true);
  });
});
