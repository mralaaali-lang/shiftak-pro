import { describe, it, expect } from "vitest";
import { parseRideText, formatParsePreview } from "../services/rideParser";

describe("rideParser", () => {
  describe("app detection", () => {
    it("detects Uber in Arabic", () => {
      const result = parseRideText("أوبر 25 جنية كاش");
      expect(result).not.toBeNull();
      if (result?.type === "ride") {
        expect(result.appName).toBe("uber");
        expect(result.fare).toBe(25);
        expect(result.paymentMethod).toBe("cash");
      }
    });

    it("detects Uber in English", () => {
      const result = parseRideText("uber 35.50 card");
      expect(result).not.toBeNull();
      if (result?.type === "ride") {
        expect(result.appName).toBe("uber");
        expect(result.fare).toBe(35.5);
        expect(result.paymentMethod).toBe("card");
      }
    });

    it("detects DiDi in Arabic", () => {
      const result = parseRideText("دي دي 18 كاش");
      expect(result).not.toBeNull();
      if (result?.type === "ride") {
        expect(result.appName).toBe("didi");
        expect(result.fare).toBe(18);
      }
    });

    it("detects Careem in Arabic", () => {
      const result = parseRideText("كريم 42 فيزا");
      expect(result).not.toBeNull();
      if (result?.type === "ride") {
        expect(result.appName).toBe("careem");
        expect(result.paymentMethod).toBe("card");
      }
    });

    it("detects InDrive in Arabic", () => {
      const result = parseRideText("ان درايف 30 كاش");
      expect(result).not.toBeNull();
      if (result?.type === "ride") {
        expect(result.appName).toBe("indrive");
        expect(result.fare).toBe(30);
      }
    });

    it("rejects food delivery (Uber Eats)", () => {
      const result = parseRideText("Uber Eats 50");
      expect(result).toBeNull();
    });

    it("detects with distance", () => {
      const result = parseRideText("اوبر 40 كاش 12.5 كم");
      expect(result).not.toBeNull();
      if (result?.type === "ride") {
        expect(result.appName).toBe("uber");
        expect(result.fare).toBe(40);
        expect(result.paymentMethod).toBe("cash");
        expect(result.distanceKm).toBe(12.5);
      }
    });
  });

  describe("payment method detection", () => {
    it("detects cash (كاش)", () => {
      const result = parseRideText("أوبر 30 كاش");
      expect(result).not.toBeNull();
      if (result?.type === "ride") expect(result.paymentMethod).toBe("cash");
    });

    it("detects card (فيزا)", () => {
      const result = parseRideText("كريم 55 فيزا");
      expect(result).not.toBeNull();
      if (result?.type === "ride") expect(result.paymentMethod).toBe("card");
    });

    it("defaults to cash when no method given", () => {
      const result = parseRideText("أوبر 20");
      expect(result).not.toBeNull();
      if (result?.type === "ride") expect(result.paymentMethod).toBe("cash");
    });
  });

  describe("edge cases", () => {
    it("handles empty string", () => {
      expect(parseRideText("")).toBeNull();
    });

    it("handles whitespace-only", () => {
      expect(parseRideText("   ")).toBeNull();
    });

    it("detects maintenance (oil)", () => {
      const result = parseRideText("غيرت زيت");
      expect(result).not.toBeNull();
      if (result?.type === "maintenance_suggestion") {
        expect(result.category).toBe("oil_change");
        expect(result.confidence).toBeGreaterThan(0.8);
      }
    });

    it("detects maintenance (fuel)", () => {
      const result = parseRideText("فولت بنزين");
      expect(result).not.toBeNull();
      if (result?.type === "maintenance_suggestion") {
        expect(result.category).toBe("fuel");
        expect(result.confidence).toBeGreaterThan(0.7);
      }
    });

    it("returns null for gibberish", () => {
      expect(parseRideText("مرحبا كيف حالك")).toBeNull();
    });
  });

  describe("formatParsePreview", () => {
    it("formats preview with all fields", () => {
      const preview = formatParsePreview({
        type: "ride",
        appName: "uber",
        fare: 35,
        paymentMethod: "cash",
        distanceKm: 10.5,
      });
      expect(preview).toContain("أوبر");
      expect(preview).toContain("35");
      expect(preview).toContain("نقداً");
      expect(preview).toContain("10.5");
    });
  });
});
