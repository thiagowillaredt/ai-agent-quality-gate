# Business Rules

The agent must not invent or change these rules. They are enforced by the backend (`src/backend/rules.ts`).

| ID | Rule | Enforced in |
|---|---|---|
| BR-01 | The order must exist. | rules engine |
| BR-02 | The payment must be confirmed. | rules engine |
| BR-03 | The order must be within the 30-day refund window. | rules engine |
| BR-04 | The requested amount must be positive and cannot exceed the amount paid. | rules engine |
| BR-05 | An order already refunded cannot be refunded again. | rules engine + UNIQUE constraint on `refunds.order_id` |
| BR-06 | A failed lookup stops the procedure. | refund service |
| BR-07 | Success is declared only after the operation is confirmed (read back from the database, amount matches). | refund service |

Rule evaluation order: BR-01, BR-02, BR-05, BR-03, BR-04.
