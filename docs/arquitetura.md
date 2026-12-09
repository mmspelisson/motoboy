# Arquitetura

## Visão geral

```
                ┌──────────────────────┐        ┌──────────────────────┐
                │  PWA do cliente      │        │  PWA do painel        │
                │  apps/cliente        │        │  apps/admin           │
                │  React + Vite        │        │  React + Vite         │
                └─────────┬────────────┘        └──────────┬───────────┘
                    HTTP + SSE (tempo real)          HTTP + SSE (tempo real)
                          │                                │
                ┌─────────▼────────────────────────────────▼───────────┐
                │                    API (apps/api)                     │
                │  Fastify                                              │
                │  routes/ ─► domain/OrderService ─► repositories/      │
                │                     │                                 │
                │               integrations/ (contratos)               │
                └───────┬──────────────┬──────────────┬───────────┬─────┘
                        │              │              │           │
                  WhatsApp Cloud   Gateway Pix     Foody API    Mapas
                  (webhook ↔)     (webhook ↔)    (webhook ↔)  (distância)
```

`packages/shared` é importado pelos três: tipos, validação (zod), **regra de preço** e status.
`packages/ui` guarda a identidade visual comum.

## Decisões

| Decisão | Por quê |
| --- | --- |
| **Monorepo com npm workspaces** | Os dois PWAs e a API compartilham tipos e regras. Uma mudança no pedido quebra a compilação de quem não acompanhou, em vez de quebrar em produção. |
| **PWA (React + Vite + vite-plugin-pwa)** | Um único código para celular, tablet e computador; instalável; sem loja de aplicativos. React porque o painel tem bastante estado (filtros, detalhe, tempo real, formulário de taxas). |
| **Regra de preço em `shared/pricing.ts`** | A API cobra com ela e o simulador do painel usa a mesma função: o que o administrador simula é exatamente o que o cliente paga. Testada em `pricing.test.ts`. |
| **Preço sempre calculado no servidor** | O PWA pede um *orçamento* (`POST /api/quotes`) e confirma pelo `quoteId`. O valor enviado pelo navegador nunca é usado. O orçamento vale 15 min e vira no máximo um pedido. |
| **Dinheiro em centavos (inteiros)** | Evita erros de arredondamento de ponto flutuante. A formatação para “R$ 13,50” só acontece na tela. |
| **Link do WhatsApp assinado (HMAC)** | O link carrega o telefone do cliente assinado e com validade de 24 h. Ninguém consegue pedir em nome de outro número trocando a URL. |
| **Link de acompanhamento com token aleatório** | `/acompanhar/<token>` não expõe o número sequencial do pedido nem dados de terceiros (`domain/views.ts` recorta o que o cliente vê). |
| **Integrações atrás de interfaces** (`integrations/types.ts`) | Trocar de gateway Pix ou ligar o Foody real não mexe em regra de negócio. Em dev, implementações simuladas permitem testar o fluxo inteiro sem contas externas. |
| **Máquina de estados do pedido** (`shared/status.ts`) | Só transições válidas são aceitas. Webhook atrasado ou duplicado do Foody é ignorado em vez de “voltar” o status. |
| **Tempo real por SSE** | Mais simples que WebSocket, atravessa proxies, reconecta sozinho. O fluxo é só servidor → navegador. |
| **Repositórios com interface** | Hoje em memória; o Postgres entra implementando `OrderRepository` e `TariffRepository`, sem tocar no resto. |

## Ciclo de vida do pedido

```
            Pix                                   dinheiro
created ──► awaiting_payment ──(pago)──► dispatching ◄── created
                 │                          │   ▲
          (vence)│                   (falha)│   │(admin corrige e reenvia)
                 ▼                          ▼   │
            pix_expired                 foody_error
                                            
dispatching ──► to_pickup ──► delivering ──► delivered
     └──────────────┴─────────────┴──► canceled (admin; estorna Pix pago)
```

Toda mudança passa por `OrderService.transition`, que: valida a transição → registra o evento com horário → salva → publica no barramento (painéis e cliente atualizam) → manda WhatsApp quando faz sentido.

Pix pago **depois** de vencido ou cancelado é estornado automaticamente.

## Estrutura de pastas

```
apps/
  api/src/
    config.ts                 variáveis de ambiente validadas (falha ao subir se faltar segredo em produção)
    app.ts                    composition root: escolhe implementações e registra rotas
    server.ts                 inicialização, seed de demonstração, varredura de Pix vencido
    domain/order-service.ts   todas as regras do ciclo de vida
    domain/views.ts           o que o cliente pode ver do pedido
    repositories/             persistência (interface + implementação em memória)
    integrations/types.ts     contratos de WhatsApp, Pix, Foody e mapas
    integrations/mock/        implementações simuladas (dev)
    integrations/live/        implementações reais (a fazer; ver README da pasta)
    routes/public.ts          rotas do PWA do cliente
    routes/admin.ts           rotas do painel (autenticadas)
    routes/webhooks.ts        entradas do WhatsApp, Pix e Foody
    routes/dev.ts             atalhos só para desenvolvimento
  cliente/src/
    screens/                  OrderFlow → OrderForm → Summary → (PixPayment | Tracking)
    components/, hooks/, lib/
  admin/src/
    pages/                    Login, Orders (acompanhamento), Tariffs (taxas + simulador)
    components/, hooks/, lib/
packages/
  shared/src/                 types, schemas, pricing, status, money, time
  ui/src/                     tokens.css, Logo
```

## API

| Método | Rota | Quem chama |
| --- | --- | --- |
| GET | `/api/session` | PWA cliente (cabeçalho `X-Session` com o token do link) |
| POST | `/api/quotes` | PWA cliente |
| POST | `/api/orders` | PWA cliente |
| GET | `/api/orders/:token` e `/api/orders/:token/stream` | PWA cliente (acompanhamento) |
| GET | `/api/admin/orders`, `/api/admin/stream` | Painel |
| POST | `/api/admin/orders/:id/cancel`, `/retry` | Painel |
| GET/PUT | `/api/admin/tariff` | Painel |
| GET/POST | `/webhooks/whatsapp` | Meta |
| POST | `/webhooks/pix` | Gateway Pix |
| POST | `/webhooks/foody` | Foody |
| * | `/api/dev/*` | Só com `INTEGRATIONS=mock` |

## Roadmap

1. **Foody** — confirmar criação de entrega via API, webhooks (ou consulta periódica) de status, dados do motoboy e localização. Mapear o formato real em `routes/webhooks.ts` e implementar `integrations/live/foody.ts`.
2. **Pix** — escolher provedor (Efí, Mercado Pago, Asaas ou banco), implementar `PixGateway`, validar assinatura do webhook.
3. **WhatsApp** — número verificado na Cloud API, validar `X-Hub-Signature-256`, template de mensagem para avisos de status fora da janela de 24 h.
4. **Mapas** — Google Distance Matrix ou OSRM em `GeoProvider`; autocompletar endereço/CEP no formulário.
5. **Postgres** — implementar os repositórios; trocar o `EventBus` por `LISTEN/NOTIFY` ao rodar mais de uma instância.
6. **Login do painel** — usuários com senha (ou Google/Microsoft), papéis (administrador/atendente), registro de quem cancelou/reenviou.
7. **Mapa real no acompanhamento** — se o Foody fornecer a posição do motoboy.
8. **Relatórios** — faturamento por período, por cliente, exportação.
9. **Observabilidade** — logs estruturados já existem (pino); adicionar alerta para `foody_error`.
