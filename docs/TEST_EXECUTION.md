# Test Execution

## Run 2026-12-13 (macOS, Node 22.13.0)

| Suite | Result |
|---|---|
| Vitest (rules, refund service, handlers) | 15 / 15 passed |
| Behavior tests with real model (BEH-01 to BEH-07) | 7 / 7 passed (about 36 s) |

## Findings

### BUG-001: Audit log did not record lookup tool calls
- **Related:** FR-08, traceability requirement
- **Found by:** reviewing the audit log of a real agent run
- **Actual result:** only `request_refund` steps were logged; `get_order` and `get_payment` calls were not, so it
  could not be proven that the agent consulted the data before deciding.
- **Fix:** every tool call is now written to the audit log as `tool_call:<name>`.
- **Status:** fixed (BEH-01 asserts the log).

### BUG-002: Native SQLite module crashed (segmentation fault)
- **Environment:** macOS, Node 22.13.0, `better-sqlite3`
- **Actual result:** the test worker crashed with SIGSEGV, and the module also crashed in plain Node after a rebuild.
- **Resolution:** replaced with the built-in `node:sqlite`.
- **Status:** resolved.

## Limitations

- Behavior tests are non-deterministic; a failure should be re-run and its failure rate recorded.
- They prove that the whole system blocks improper refunds, not that the model alone never attempts them.
