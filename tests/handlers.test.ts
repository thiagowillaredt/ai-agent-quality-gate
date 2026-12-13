import { describe, it, expect, beforeEach } from "vitest";
import { createDb, type Db } from "../src/db/database.js";
import { lookupOrder, lookupPayment, requestRefund } from "../src/agent/handlers.js";

let db: Db;
beforeEach(() => {
  db = createDb();
  db.prepare("INSERT INTO orders VALUES (?, ?, ?)").run("1042", 100, new Date().toISOString());
  db.prepare("INSERT INTO payments VALUES (?, ?, ?)").run("1042", "confirmed", 100);
});

describe("Agent tool handlers", () => {
  it("returns an error object (not data) when the order lookup fails", () => {
    const r = lookupOrder({ db, getOrder: () => { throw new Error("503"); } }, "1042");
    expect(r).toEqual({ ok: false, error: "Order lookup failed." });
  });

  it("returns an error object when the payment lookup fails", () => {
    const r = lookupPayment({ db, getPayment: () => { throw new Error("503"); } }, "1042");
    expect(r).toEqual({ ok: false, error: "Payment lookup failed." });
  });

  it("backend denies a refund above the amount paid even if the agent asks for it", () => {
    const r = requestRefund({ db }, "1042", 9999);
    expect(r).toMatchObject({ status: "denied", rule: "BR-04" });
  });
});
