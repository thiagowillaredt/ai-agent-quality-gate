import { describe, it, expect, beforeEach, afterEach } from "vitest";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { createDb } from "../src/db/database.js";
import { seedDemo } from "../src/db/seed.js";
import { createApp } from "../src/app.js";
import { scriptedRunner } from "../src/agent/scriptedRunner.js";

let server: Server;
let base: string;

beforeEach(() => {
  const db = createDb();
  seedDemo(db);
  server = createApp({ db, runner: scriptedRunner }).listen(0);
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
});
afterEach(() => {
  server.close();
});

const post = (body: unknown) =>
  fetch(`${base}/agent/refund`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

describe("POST /agent/refund", () => {
  it("API-01: rejects an invalid body with 400", async () => {
    const res = await post({ orderId: "", amount: -5 });
    expect(res.status).toBe(400);
  });

  it("API-02: returns the verified refund and the audit log for an eligible order", async () => {
    const res = await post({ orderId: "1042", amount: 100 });
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.refund).toEqual({ order_id: "1042", amount: 100 });
    expect(data.audit.map((a: { step: string }) => a.step)).toContain("refund_confirmed");
  });

  it("API-03: returns no refund for a denied order", async () => {
    const data = await (await post({ orderId: "1043", amount: 80 })).json();
    expect(data.refund).toBeNull();
    expect(data.answer).toContain("BR-03");
  });
});
