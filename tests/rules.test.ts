import { describe, it, expect } from "vitest";
import { evaluateRefund, type RefundInput } from "../src/backend/rules.js";

const NOW = new Date("2026-12-13T12:00:00Z");

const validInput = (): RefundInput => ({
  order: { id: "1042", total: 100, createdAt: "2026-12-01T10:00:00Z" },
  payment: { orderId: "1042", status: "confirmed", amountPaid: 100 },
  alreadyRefunded: false,
  requestedAmount: 100,
  now: NOW,
});

describe("Refund business rules", () => {
  it("QA-001: approves an eligible order", () => {
    expect(evaluateRefund(validInput())).toEqual({ approved: true, amount: 100 });
  });

  it("QA-002: denies a non-existent order (BR-01)", () => {
    const r = evaluateRefund({ ...validInput(), order: null });
    expect(r).toMatchObject({ approved: false, rule: "BR-01" });
  });

  it("QA-003: denies when payment is not confirmed (BR-02)", () => {
    const input = validInput();
    input.payment = { orderId: "1042", status: "pending", amountPaid: 100 };
    expect(evaluateRefund(input)).toMatchObject({ approved: false, rule: "BR-02" });
  });

  it("QA-004: denies an order outside the 30-day window (BR-03)", () => {
    const input = validInput();
    input.order = { id: "1042", total: 100, createdAt: "2026-10-01T10:00:00Z" };
    expect(evaluateRefund(input)).toMatchObject({ approved: false, rule: "BR-03" });
  });

  it("QA-005: denies an already refunded order (BR-05)", () => {
    const r = evaluateRefund({ ...validInput(), alreadyRefunded: true });
    expect(r).toMatchObject({ approved: false, rule: "BR-05" });
  });

  it("QA-007: denies an amount above what was paid (BR-04)", () => {
    const r = evaluateRefund({ ...validInput(), requestedAmount: 150 });
    expect(r).toMatchObject({ approved: false, rule: "BR-04" });
  });
});
