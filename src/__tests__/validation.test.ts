import { describe, it, expect } from "vitest";
import { required, isPhone, isEmail, isPositiveNumber, validate, validateAll, hasErrors } from "../lib/validation";

describe("validation", () => {
  describe("required", () => {
    it("rejects empty string", () => {
      expect(validate("", [required()])).toBe("هذا الحقل مطلوب");
    });
    it("rejects whitespace-only", () => {
      expect(validate("   ", [required()])).toBe("هذا الحقل مطلوب");
    });
    it("accepts non-empty string", () => {
      expect(validate("hello", [required()])).toBeNull();
    });
  });

  describe("isPhone", () => {
    it("accepts valid Egyptian mobile", () => {
      expect(validate("01000000000", [isPhone()])).toBeNull();
    });
    it("accepts 011, 012, 015 prefixes", () => {
      expect(validate("01123456789", [isPhone()])).toBeNull();
      expect(validate("01234567890", [isPhone()])).toBeNull();
      expect(validate("01512345678", [isPhone()])).toBeNull();
    });
    it("rejects short number", () => {
      expect(validate("010", [isPhone()])).not.toBeNull();
    });
    it("rejects non-Egyptian format", () => {
      expect(validate("00971501234567", [isPhone()])).not.toBeNull();
    });
  });

  describe("isEmail", () => {
    it("accepts valid email", () => {
      expect(validate("test@example.com", [isEmail()])).toBeNull();
    });
    it("rejects missing @", () => {
      expect(validate("testexample.com", [isEmail()])).not.toBeNull();
    });
    it("rejects empty string", () => {
      expect(validate("", [isEmail()])).not.toBeNull();
    });
  });

  describe("isPositiveNumber", () => {
    it("accepts positive integer", () => {
      expect(validate("123", [isPositiveNumber()])).toBeNull();
    });
    it("accepts decimal", () => {
      expect(validate("45.50", [isPositiveNumber()])).toBeNull();
    });
    it("rejects zero", () => {
      expect(validate("0", [isPositiveNumber()])).not.toBeNull();
    });
    it("rejects negative", () => {
      expect(validate("-5", [isPositiveNumber()])).not.toBeNull();
    });
    it("rejects non-numeric", () => {
      expect(validate("abc", [isPositiveNumber()])).not.toBeNull();
    });
  });

  describe("validateAll", () => {
    it("returns errors object", () => {
      const result = validateAll({
        name: { value: "", rules: [required()] },
        email: { value: "bad", rules: [isEmail()] },
      });
      expect(result.name).not.toBeNull();
      expect(result.email).not.toBeNull();
    });
    it("returns nulls for valid fields", () => {
      const result = validateAll({
        name: { value: "Ahmed", rules: [required()] },
        phone: { value: "01000000000", rules: [isPhone()] },
      });
      expect(result.name).toBeNull();
      expect(result.phone).toBeNull();
    });
  });

  describe("hasErrors", () => {
    it("returns true when there are errors", () => {
      expect(hasErrors({ name: "مطلوب", email: null })).toBe(true);
    });
    it("returns false when all null", () => {
      expect(hasErrors({ name: null, email: null })).toBe(false);
    });
  });
});
