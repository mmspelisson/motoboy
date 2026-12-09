# Entrega Express – notas para o Claude

- Monorepo npm workspaces: `apps/{api,cliente,admin}`, `packages/{shared,ui}`. Ver `docs/arquitetura.md`.
- Regras de negócio e tipos ficam em `packages/shared` (fonte única). Preço: `calculatePrice` em `pricing.ts` — mudou a regra, atualize `pricing.test.ts`.
- Dinheiro sempre em centavos (`*Cents`). Textos da interface em português do Brasil.
- Mudança de status do pedido só via `OrderService.transition` (respeita `ALLOWED_TRANSITIONS`).
- Integrações externas só através das interfaces de `apps/api/src/integrations/types.ts`.
- Portas de dev: API 3340, cliente 5180, painel 5181 (5173 é usada por outro projeto nesta máquina).
- Antes de concluir: `npm run typecheck && npm test && npm run build`.
