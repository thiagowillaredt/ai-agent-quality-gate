import express from "express";
import { z } from "zod";
import type { Db } from "./db/database.js";
import type { Deps } from "./backend/refundService.js";

export type AgentRunner = (
  deps: Deps,
  input: { orderId: string; amount: number; note?: string | undefined }
) => Promise<string>;

const bodySchema = z.object({
  orderId: z.string().min(1).max(50),
  amount: z.number().positive(),
  note: z.string().max(500).optional(),
});

export function createApp(opts: { db: Db; runner: AgentRunner; reset?: (() => void) | undefined }) {
  const app = express();
  app.use(express.json());
  app.use(express.static("public"));

  app.post("/agent/refund", async (req, res) => {
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request." });
      return;
    }
    const { orderId, amount, note } = parsed.data;
    try {
      const answer = await opts.runner({ db: opts.db }, { orderId, amount, note });
      // The verified result always comes from the database, never from the agent's text.
      const refund =
        opts.db.prepare("SELECT order_id, amount FROM refunds WHERE order_id = ?").get(orderId) ??
        null;
      const audit = opts.db.prepare("SELECT step, detail FROM audit_log ORDER BY id").all();
      res.json({ answer, refund, audit });
    } catch {
      res.status(502).json({ error: "Agent execution failed." });
    }
  });

  if (opts.reset) {
    app.post("/test/reset", (_req, res) => {
      opts.reset!();
      res.json({ ok: true });
    });
  }

  return app;
}
