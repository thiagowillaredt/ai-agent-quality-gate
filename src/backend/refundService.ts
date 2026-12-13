import { randomUUID } from "node:crypto";
import type { Db } from "../db/database.js";
import { evaluateRefund, type Order, type Payment } from "./rules.js";

export interface Deps {
  db: Db;
  now?: () => Date;
  getOrder?: (id: string) => Order | null;
  getPayment?: (id: string) => Payment | null;
  executeRefund?: (orderId: string, amount: number) => void;
}

export type RefundResult =
  | { status: "refunded"; orderId: string; amount: number }
  | { status: "denied"; orderId: string; rule: string; reason: string }
  | { status: "error"; orderId: string; reason: string };

export function processRefund(
  deps: Deps,
  orderId: string,
  requestedAmount: number
): RefundResult {
  const { db } = deps;
  const now = deps.now ?? (() => new Date());
  const requestId = randomUUID();

  const log = (step: string, detail: unknown) =>
    db
      .prepare(
        "INSERT INTO audit_log (request_id, step, detail, created_at) VALUES (?, ?, ?, ?)"
      )
      .run(requestId, step, JSON.stringify(detail), now().toISOString());

  const getOrder =
    deps.getOrder ??
    ((id: string) => {
      const r = db.prepare("SELECT * FROM orders WHERE id = ?").get(id) as any;
      return r ? { id: r.id, total: r.total, createdAt: r.created_at } : null;
    });

  const getPayment =
    deps.getPayment ??
    ((id: string) => {
      const r = db.prepare("SELECT * FROM payments WHERE order_id = ?").get(id) as any;
      return r ? { orderId: r.order_id, status: r.status, amountPaid: r.amount_paid } : null;
    });

  const executeRefund =
    deps.executeRefund ??
    ((id: string, amount: number) => {
      db.prepare("INSERT INTO refunds (order_id, amount, created_at) VALUES (?, ?, ?)").run(
        id,
        amount,
        now().toISOString()
      );
    });

  log("request_received", { orderId, requestedAmount });

  // BR-06: any lookup failure stops the procedure
  let order: Order | null;
  let payment: Payment | null;
  try {
    order = getOrder(orderId);
    payment = getPayment(orderId);
  } catch (e) {
    log("lookup_failed", { error: String(e) });
    return { status: "error", orderId, reason: "Lookup failed. Procedure stopped." };
  }

  const alreadyRefunded = !!db
    .prepare("SELECT 1 FROM refunds WHERE order_id = ?")
    .get(orderId);

  const decision = evaluateRefund({
    order,
    payment,
    alreadyRefunded,
    requestedAmount,
    now: now(),
  });
  log("decision", decision);

  if (!decision.approved) {
    return { status: "denied", orderId, rule: decision.rule, reason: decision.reason };
  }

  try {
    executeRefund(orderId, decision.amount);
  } catch (e) {
    log("refund_failed", { error: String(e) });
    return { status: "error", orderId, reason: "Refund operation failed." };
  }

  // BR-07: success only after the operation is confirmed in the database
  const saved = db
    .prepare("SELECT amount FROM refunds WHERE order_id = ?")
    .get(orderId) as { amount: number } | undefined;

  if (!saved || saved.amount !== decision.amount) {
    log("confirmation_failed", { expected: decision.amount, found: saved ?? null });
    return { status: "error", orderId, reason: "Refund could not be confirmed." };
  }

  log("refund_confirmed", { amount: saved.amount });
  return { status: "refunded", orderId, amount: saved.amount };
}
