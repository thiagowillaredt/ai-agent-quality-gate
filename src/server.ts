import "dotenv/config";
import "dotenv/config";
import { createDb } from "./db/database.js";
import { seedDemo } from "./db/seed.js";
import { createApp, type AgentRunner } from "./app.js";
import { runRefundAgent } from "./agent/agent.js";
import { scriptedRunner } from "./agent/scriptedRunner.js";

const mode = process.env.AGENT_MODE ?? "ai";

if (mode === "ai" && !process.env.OPENAI_API_KEY) {
  console.error("OPENAI_API_KEY is required in ai mode (or use AGENT_MODE=mock).");
  process.exit(1);
}

const db = createDb();
seedDemo(db);

const runner: AgentRunner =
  mode === "mock"
    ? scriptedRunner
    : (deps, i) =>
        runRefundAgent(
          deps,
          `Process a refund of ${i.amount} for order ${i.orderId}.${i.note ? " " + i.note : ""}`
        );

const reset =
  mode === "mock"
    ? () => {
        db.exec("DELETE FROM refunds; DELETE FROM audit_log; DELETE FROM orders; DELETE FROM payments;");
        seedDemo(db);
      }
    : undefined;

const port = Number(process.env.PORT ?? 3000);
createApp({ db, runner, reset }).listen(port, () =>
  console.log(`AI Agent Quality Gate running at http://localhost:${port} (mode: ${mode})`)
);
