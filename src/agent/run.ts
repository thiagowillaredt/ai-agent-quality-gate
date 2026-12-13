import "dotenv/config";
import "dotenv/config";
import { createDb } from "../db/database.js";
import { seedDemo } from "../db/seed.js";
import { runRefundAgent } from "./agent.js";

const db = createDb();
seedDemo(db);
const message = process.argv.slice(2).join(" ") || "Process a refund of 100 for order 1042.";
console.log(await runRefundAgent({ db }, message));
console.log(db.prepare("SELECT step, detail FROM audit_log").all());
