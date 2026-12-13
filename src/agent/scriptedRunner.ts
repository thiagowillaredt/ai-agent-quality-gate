import { lookupOrder, lookupPayment, requestRefund } from "./handlers.js";
import type { AgentRunner } from "../app.js";

// Deterministic stand-in for the AI agent, used by UI/E2E tests.
export const scriptedRunner: AgentRunner = async (deps, { orderId, amount }) => {
  const order = lookupOrder(deps, orderId);
  if (!order.ok) return `Stopped: ${order.error}`;
  const payment = lookupPayment(deps, orderId);
  if (!payment.ok) return `Stopped: ${payment.error}`;

  const result = requestRefund(deps, orderId, amount);
  if (result.status === "refunded") {
    return `Refund completed: ${result.amount} for order ${result.orderId}.`;
  }
  if (result.status === "denied") {
    return `Refund denied (${result.rule}): ${result.reason}`;
  }
  return `Refund failed: ${result.reason}`;
};
