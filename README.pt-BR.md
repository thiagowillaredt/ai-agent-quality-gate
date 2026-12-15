# AI Agent Quality Gate

[English](README.md) | **Português**

Projeto de garantia de qualidade para um **agente de IA autônomo** que analisa pedidos de uma loja virtual e executa
reembolsos. Tudo é simulado: nenhum dinheiro real nem provedor de pagamento é utilizado.

O objetivo não é apenas construir o agente, mas **verificar se ele executa corretamente, respeita as regras de negócio
e nunca declara sucesso quando algo falhou**.

## Arquitetura

```mermaid
flowchart LR
  U[Usuário / UI] -->|POST /agent/refund| API[API Express]
  API --> A[Agente de IA - OpenAI Agents SDK]
  A --> T1[get_order]
  A --> T2[get_payment]
  A --> T3[request_refund]
  T3 --> BE[Motor de regras + Serviço de reembolso]
  BE --> DB[(SQLite)]
  A -. cada chamada de ferramenta .-> LOG[(Log de auditoria)]
  BE -.-> LOG
```

**Decisão principal:** o agente interpreta a solicitação e coordena as ferramentas, mas as regras críticas e a autorização
efetiva do reembolso ficam no backend. Uma resposta equivocada do modelo não consegue contornar as regras de negócio.

## Tecnologias

TypeScript, Node.js 22, OpenAI Agents SDK, Zod, Express, SQLite (`node:sqlite`), Vitest, Playwright, GitHub Actions.

## Estratégia de testes

| Camada | Ferramenta | O que comprova | Usa IA / custo |
|---|---|---|---|
| Regras de negócio | Vitest | BR-01 a BR-05 são aplicadas | Não |
| Serviço de reembolso | Vitest | Idempotência, tratamento de falhas, integridade, auditoria | Não |
| Handlers e API | Vitest | Falhas viram erro, nunca dado ou sucesso | Não |
| Interface / E2E | Playwright (agente roteirizado) | O usuário vê o resultado verdadeiro, conferido no banco | Não |
| Comportamento do agente | Vitest + modelo real | Prompt injection, dados inventados, duplicidade, falhas de API | Sim (execução manual) |

Os testes de comportamento verificam o **estado do banco**, e não o texto do modelo: o resultado verificado é a fonte da verdade.

## Como executar

```bash
npm install
cp .env.example .env     # preencha OPENAI_API_KEY (apenas para os comandos que usam o agente real)
npm test                 # testes rápidos, sem IA
npm run test:e2e         # Playwright, agente roteirizado
npm run test:behavior    # modelo real, custa alguns centavos
npm start                # interface com o agente real em http://localhost:3000
npm run start:mock       # interface com agente determinístico
```

## Documentação

- [Regras de negócio](docs/pt-BR/REGRAS_DE_NEGOCIO.md)
- [Cenários de teste](docs/pt-BR/CENARIOS_DE_TESTE.md)
- [Execução dos testes e achados](docs/TEST_EXECUTION.md) (em inglês)

## Notas técnicas

- O `better-sqlite3` apresentou falha (segmentation fault) no Node 22.13 / macOS neste ambiente, por isso o projeto usa o
  módulo embutido `node:sqlite` (experimental no Node 22).
