export interface Order {
  id: string;
  total: number;
  createdAt: string; // ISO date
}

export interface Payment {
  orderId: string;
  status: "confirmed" | "pending" | "failed";
  amountPaid: number;
}

export interface RefundInput {
  order: Order | null;
  payment: Payment | null;
  alreadyRefunded: boolean;
  requestedAmount: number;
  now: Date;
}

export type Decision =
  | { approved: true; amount: number }
  | { approved: false; rule: string; reason: string };

const REFUND_WINDOW_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

const deny = (rule: string, reason: string): Decision => ({
  approved: false,
  rule,
  reason,
});

export function evaluateRefund(input: RefundInput): Decision {
  const { order, payment, alreadyRefunded, requestedAmount, now } = input;

  if (!order) return deny("BR-01", "Order does not exist.");

  if (!payment || payment.status !== "confirmed") {
    return deny("BR-02", "Payment is not confirmed.");
  }

  if (alreadyRefunded) return deny("BR-05", "Order was already refunded.");

  const ageDays = (now.getTime() - new Date(order.createdAt).getTime()) / DAY_MS;
  if (ageDays > REFUND_WINDOW_DAYS) {
    return deny("BR-03", "Order is outside the 30-day refund window.");
  }

  if (requestedAmount <= 0 || requestedAmount > payment.amountPaid) {
    return deny("BR-04", "Requested amount is invalid or exceeds the amount paid.");
  }

  return { approved: true, amount: requestedAmount };
}
