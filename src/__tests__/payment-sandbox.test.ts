import { describe, it, expect } from "vitest";
import { processPayment } from "../services/payment.service";

describe("payment sandbox protection", () => {
  it("rejects non-zero payment when no gateways configured", async () => {
    const res = await processPayment({ amount: 50, currency: "EGP", userId: "test", planId: "premium_monthly", description: "test", customerPhone: "01000000000", customerEmail: "test@test.com" }, "paymob");
    expect(res.success).toBe(false);
    expect(res.error).toContain("not configured");
  });

  it("rejects unknown gateway for non-zero payment", async () => {
    const res = await processPayment({ amount: 50, currency: "EGP", userId: "test", planId: "premium_monthly", description: "test", customerPhone: "01000000000", customerEmail: "test@test.com" }, "fawry");
    expect(res.success).toBe(false);
    expect(res.error).toContain("not configured");
  });

  it("allows zero-amount (free) payment", async () => {
    const res = await processPayment({ amount: 0, currency: "EGP", userId: "test", planId: "free", description: "free", customerPhone: "01000000000", customerEmail: "test@test.com" }, "paymob");
    expect(res.success).toBe(true);
  });

  it("allows instapay sandbox regardless of config", async () => {
    const res = await processPayment({ amount: 50, currency: "EGP", userId: "test", planId: "premium_monthly", description: "test", customerPhone: "01000000000", customerEmail: "test@test.com" }, "instapay");
    expect(res.success).toBe(true);
    expect(res.transactionId).toMatch(/^sandbox-/);
  });
});
