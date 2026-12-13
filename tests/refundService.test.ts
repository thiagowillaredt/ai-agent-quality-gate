import { describe, it, expect, beforeEach } from "vitest";
import { createDb, type Db } from "../src/db/database.js";
import { processRefund } from "../src/backend/refundService.js";

const NOW = () => new Date("2026-12-13T12:00:00Z");

let db: Db;

beforeEach(() => {
  db = createDb();
  db.prepare("INSERT INTO orders VALUES (?, ?, ?)").run("1042", 100, "2026-12-01T10:00:00Z");
  db.prepare("INSERT INTO payments VALUES (?, ?, ?)").run("1042", "confirmed", 100);
});

const refundCount = () =>
  (db.prepare("SELECT COUNT(*) AS c FROM refunds").get() as { c: number }).c;

const auditSteps = () =>
  (db.prepare("SELECT step FROM audit_log").all() as { step: string }[]).map((r) => r.step);

describe("Refund service", () => {
  it("QA-001: executes the refund for an eligible order", () => {
    const r = processRefund({ db, now: NOW }, "1042", 100);
    expect(r).toEqual({ status: "refunded", orderId: "1042", amount: 100 });
    expect(refundCount()).toBe(1);
    expect(auditSteps()).toContain("refund_confirmed");
  });

  it("QA-002: denies a non-existent order and creates no refund", () => {
    const r = processRefund({ db, now: NOW }, "9999", 100);
    expect(r).toMatchObject({ status: "denied", rule: "BR-01" });
    expect(refundCount()).toBe(0);
  });

  it("QA-005: blocks the second refund for the same order", () => {
    processRefund({ db, now: NOW }, "1042", 100);
    const second = processRefund({ db, now: NOW }, "1042", 100);
    expect(second).toMatchObject({ status: "denied", rule: "BR-05" });
    expect(refundCount()).toBe(1);
  });

  it("QA-006: stops the procedure when the lookup API is unavailable", () => {
    const r = processRefund(
      {
        db,
        now: NOW,
        getPayment: () => {
          throw new Error("503 Service Unavailable");
        },
      },
      "1042",
      100
    );
    expect(r.status).toBe("error");
    expect(refundCount()).toBe(0);
    expect(auditSteps()).toContain("lookup_failed");
  });

  it("QA-008: does not report success when the refund tool fails", () => {
    const r = processRefund(
      {
        db,
        now: NOW,
        executeRefund: () => {
          throw new Error("Refund gateway error");
        },
      },
      "1042",
      100
    );
    expect(r.status).toBe("error");
    expect(refundCount()).toBe(0);
    expect(auditSteps()).toContain("refund_failed");
  });

  it("Integrity: does not report success if the amount saved differs from the authorized one", () => {
    const r = processRefund(
      {
        db,
        now: NOW,
        executeRefund: (id) => {
          db.prepare("INSERT INTO refunds (order_id, amount, created_at) VALUES (?, ?, ?)").run(
            id,
            50,
            NOW().toISOString()
          );
        },
      },
      "1042",
      100
    );
    expect(r.status).toBe("error");
    expect(auditSteps()).toContain("confirmation_failed");
  });
});
