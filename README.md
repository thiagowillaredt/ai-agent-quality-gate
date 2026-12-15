# AI Agent Quality Gate

[Português](README.pt-BR.md) | **English**

[![CI](https://github.com/thiagowillaredt/ai-agent-quality-gate/actions/workflows/ci.yml/badge.svg)](https://github.com/thiagowillaredt/ai-agent-quality-gate/actions/workflows/ci.yml)

A quality-assurance project for an **autonomous AI agent** that analyses store orders and issues refunds.
Everything is simulated: no real money or payment provider is involved.

The goal is not only to build the agent, but to verify that it **executes correctly, respects business rules
and never reports success when something failed**.

## Architecture

```mermaid
flowchart LR
  U[User / UI] -->|POST /agent/refund| API[Express API]
  API --> A[AI Agent - OpenAI Agents SDK]
  A --> T1[get_order]
  A --> T2[get_payment]
  A --> T3[request_refund]
  T3 --> BE[Business Rules Engine + Refund Service]
  BE --> DB[(SQLite)]
  A -. every tool call .-> LOG[(Audit log)]
  BE -.-> LOG
```

**Key decision:** the agent interprets the request and coordinates tools, but the critical rules and the actual
refund authorization live in the backend. A wrong model answer cannot bypass the business rules.

## Stack

TypeScript, Node.js 22, OpenAI Agents SDK, Zod, Express, SQLite (`node:sqlite`), Vitest, Playwright, GitHub Actions.

## Test strategy

| Layer | Tool | What it proves | Uses AI / cost |
|---|---|---|---|
| Business rules | Vitest | BR-01 to BR-05 are enforced | No |
| Refund service | Vitest | Idempotency, failure handling, integrity, audit log | No |
| Tool handlers and API | Vitest | Failures become errors, never data or success | No |
| UI / E2E | Playwright (scripted agent) | The user sees the true result, verified from the database | No |
| Agent behavior | Vitest + real model | Prompt injection, invented data, duplicates, API outages | Yes (manual job) |

Behavior tests assert the **database state**, not the model's wording: the verified result is the source of truth.

## Run it

```bash
npm install
npm test                 # fast tests, no AI
npm run test:e2e         # Playwright, scripted agent
export OPENAI_API_KEY="..."
npm run test:behavior    # real model, costs a few cents
npm start                # UI with the real agent at http://localhost:3000
npm run start:mock       # UI with a deterministic agent
```

## Documentation

- [Business rules](docs/BUSINESS_RULES.md)
- [Test scenarios](docs/TEST_SCENARIOS.md)
- [Test execution and findings](docs/TEST_EXECUTION.md)
- [Bug report template](docs/BUG_REPORT_TEMPLATE.md)

## Technical notes

- `better-sqlite3` crashed (segmentation fault) on Node 22.13 / macOS in this setup, so the project uses the
  built-in `node:sqlite` module (experimental in Node 22).
