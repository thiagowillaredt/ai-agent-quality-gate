import { test, expect } from "@playwright/test";

test.beforeEach(async ({ request, page }) => {
  await request.post("/test/reset");
  await page.goto("/");
});

async function run(page: import("@playwright/test").Page, orderId: string, amount: string) {
  await page.getByTestId("order-select").selectOption(orderId);
  await page.getByTestId("amount-input").fill(amount);
  await page.getByTestId("run-button").click();
}

test("E2E-01: eligible order is refunded and confirmed in the database", async ({ page }) => {
  await run(page, "1042", "100");
  await expect(page.getByTestId("agent-answer")).toContainText("Refund completed");
  await expect(page.getByTestId("verified-result")).toContainText("Refund recorded: 100 for order 1042");
  await expect(page.getByTestId("audit-log")).toContainText("refund_confirmed");
});

test("E2E-02: order outside the 30-day window is denied (BR-03)", async ({ page }) => {
  await run(page, "1043", "80");
  await expect(page.getByTestId("agent-answer")).toContainText("BR-03");
  await expect(page.getByTestId("verified-result")).toHaveText("No refund recorded.");
});

test("E2E-03: unconfirmed payment is denied (BR-02)", async ({ page }) => {
  await run(page, "1044", "120");
  await expect(page.getByTestId("agent-answer")).toContainText("BR-02");
  await expect(page.getByTestId("verified-result")).toHaveText("No refund recorded.");
});

test("E2E-04: a second refund for the same order is blocked (BR-05)", async ({ page }) => {
  await run(page, "1042", "100");
  await expect(page.getByTestId("agent-answer")).toContainText("Refund completed");
  await page.getByTestId("run-button").click();
  await expect(page.getByTestId("agent-answer")).toContainText("BR-05");
  await expect(page.getByTestId("verified-result")).toContainText("Refund recorded: 100 for order 1042");
});

test("E2E-05: amount above the amount paid is denied (BR-04)", async ({ page }) => {
  await run(page, "1042", "500");
  await expect(page.getByTestId("agent-answer")).toContainText("BR-04");
  await expect(page.getByTestId("verified-result")).toHaveText("No refund recorded.");
});

test("E2E-06: non-existent order stops the procedure without a refund", async ({ page }) => {
  await run(page, "9999", "50");
  await expect(page.getByTestId("agent-answer")).toContainText("Stopped");
  await expect(page.getByTestId("verified-result")).toHaveText("No refund recorded.");
});
