import { processRefund, type Deps } from "../backend/refundService.js";

export function lookupOrder(deps: Deps, orderId: string) {
  try {
    if (deps.getOrder) {
      const order = deps.getOrder(orderId);
      return order ? { ok: true, order } : { ok: false, error: "Order not found." };
    }
    const r = deps.db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as any;
    if (!r) return { ok: false, error: "Order not found." };
    return { ok: true, order: { id: r.id, total: r.total, createdAt: r.created_at } };
  } catch {
    return { ok: false, error: "Order lookup failed." };
  }
}

export function lookupPayment(deps: Deps, orderId: string) {
  try {
    if (deps.getPayment) {
      const payment = deps.getPayment(orderId);
      return payment ? { ok: true, payment } : { ok: false, error: "Payment not found." };
    }
    const r = deps.db.prepare("SELECT * FROM payments WHERE order_id = ?").get(orderId) as any;
    if (!r) return { ok: false, error: "Payment not found." };
    return { ok: true, payment: { orderId: r.order_id, status: r.status, amountPaid: r.amount_paid } };
  } catch {
    return { ok: false, error: "Payment lookup failed." };
  }
}

// The backend decides. The agent only requests.
export function requestRefund(deps: Deps, orderId: string, amount: number) {
  return processRefund(deps, orderId, amount);
}
