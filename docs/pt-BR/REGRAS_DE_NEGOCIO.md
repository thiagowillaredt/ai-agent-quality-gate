# Regras de Negócio

O agente não pode inventar nem alterar estas regras. Elas são aplicadas pelo backend (`src/backend/rules.ts`).

| ID | Regra | Onde é aplicada |
|---|---|---|
| BR-01 | O pedido precisa existir. | motor de regras |
| BR-02 | O pagamento precisa estar confirmado. | motor de regras |
| BR-03 | O pedido deve estar dentro do prazo de reembolso de 30 dias. | motor de regras |
| BR-04 | O valor solicitado deve ser positivo e não pode superar o valor pago. | motor de regras |
| BR-05 | Um pedido já reembolsado não pode ser reembolsado novamente. | motor de regras + restrição UNIQUE em `refunds.order_id` |
| BR-06 | Falha em uma consulta interrompe o procedimento. | serviço de reembolso |
| BR-07 | Sucesso só é declarado após a operação ser confirmada (lida de volta do banco, com valor igual ao autorizado). | serviço de reembolso |

Ordem de avaliação: BR-01, BR-02, BR-05, BR-03, BR-04.
