# Entrega Express

Pedido de motoboy pelo WhatsApp, sem digitação manual: o cliente manda um “oi”, recebe um link, preenche o pedido num PWA, paga por Pix ou em dinheiro, e a entrega é criada automaticamente no **Foody Delivery**. O administrador acompanha tudo em tempo real num painel e ajusta a tabela de taxas.

São dois PWAs (funcionam em celular, tablet e computador, e podem ser instalados na tela inicial) e uma API:

| Pasta              | O que é                                   | Quem usa         | Porta (dev) |
| ------------------ | ----------------------------------------- | ---------------- | ----------- |
| `apps/cliente`     | PWA do pedido: formulário → pagamento → acompanhamento | Cliente, pelo link do WhatsApp | 5180 |
| `apps/admin`       | PWA do painel: pedidos em tempo real e taxas | Administrador    | 5181        |
| `apps/api`         | API: WhatsApp, cálculo de preço, Pix, Foody, tempo real | Os dois PWAs e os webhooks | 3340 |
| `packages/shared`  | Tipos, validação, regra de preço e status (usados pelos três) | — | — |
| `packages/ui`      | Cores, tipografia e logo comuns            | —                | —           |

A arquitetura e as decisões estão em [docs/arquitetura.md](docs/arquitetura.md).

## Rodando na sua máquina

Pré-requisito: **Node.js 22 ou mais novo**.

```bash
npm install
cp .env.example .env      # opcional em desenvolvimento: os valores padrão já funcionam
npm run dev               # sobe API + PWA do cliente + painel juntos
```

No terminal aparece o **link de teste do cliente** (o mesmo que ele receberia no WhatsApp). Abra-o no navegador.

- Painel: http://localhost:5181 — chave de acesso em dev: `admin-dev-123`
- Em desenvolvimento as integrações são **simuladas** (`INTEGRATIONS=mock`):
  - o Pix tem o botão “Simular pagamento aprovado”;
  - o Foody “aceita” a entrega e muda o status sozinho em ~30 s (motoboy → coleta → entrega);
  - as mensagens de WhatsApp aparecem no terminal da API;
  - endereço de entrega com a palavra **“erro”** simula o Foody recusando o pedido;
  - endereço de entrega com a palavra **“longe”** simula um trajeto fora da área atendida.

### Comandos

| Comando             | O que faz                                    |
| ------------------- | -------------------------------------------- |
| `npm run dev`       | API + cliente + painel com recarga automática |
| `npm run dev:api` / `dev:cliente` / `dev:admin` | Só uma das partes |
| `npm run typecheck` | Checa os tipos de todos os pacotes           |
| `npm test`          | Testes (regra de preço, horários, dinheiro)  |
| `npm run build`     | Gera os arquivos de produção de tudo          |

## Fluxo

```
Cliente manda mensagem ──► WhatsApp Cloud API ──► POST /webhooks/whatsapp
                                                     │ responde com link assinado (telefone do cliente)
PWA do cliente ◄─────────────────────────────────────┘
  1. preenche o pedido ──► POST /api/quotes   (API calcula distância e valor; o navegador nunca define o preço)
  2. escolhe Pix/dinheiro ──► POST /api/orders
       Pix: gera cobrança ──► banco confirma ──► POST /webhooks/pix
  3. pedido pago ──► API cria a entrega no Foody
  4. Foody muda status ──► POST /webhooks/foody ──► cliente (tela + WhatsApp) e painel atualizam em tempo real
```

## Estado atual e próximos passos

Pronto: os dois PWAs, a API completa com integrações simuladas, regras de preço testadas, tempo real.

Pendente para produção (detalhes em [docs/arquitetura.md](docs/arquitetura.md#roadmap)):

1. **Confirmar com o Foody** o que a API deles oferece (criar entrega, webhooks de status, posição do motoboy).
2. Escolher o **gateway Pix** e implementar `PixGateway` real.
3. Configurar o **WhatsApp Cloud API** (número, token, webhook).
4. **Banco de dados** (Postgres) no lugar dos repositórios em memória.
5. **Login de usuários** no painel no lugar da chave única.
6. Hospedagem e domínio (ex.: `pedir.entregaexpress.app` e `painel.entregaexpress.app`).

> Observação de segurança: `npm audit` aponta avisos apenas em ferramentas de desenvolvimento (esbuild do servidor de dev, glob do gerador do service worker). As dependências que vão para produção estão sem vulnerabilidades conhecidas (`npm audit --omit=dev`).
