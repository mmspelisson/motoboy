# Integrações reais

Cada arquivo desta pasta implementa um contrato de `../types.ts` com a API real.
Enquanto não existirem, a API sobe apenas com `INTEGRATIONS=mock`.

| Contrato        | Provedor sugerido                                 | Pendências                                                        |
| --------------- | ------------------------------------------------- | ----------------------------------------------------------------- |
| `WhatsAppClient`| WhatsApp Cloud API (Meta)                          | Número verificado, template de mensagem aprovado, `APP_SECRET`    |
| `PixGateway`    | Efí, Mercado Pago, Asaas ou banco da empresa       | Escolher provedor, certificado mTLS (se exigido), webhook         |
| `FoodyClient`   | API do Foody Delivery                              | **Confirmar com o Foody**: criação de entrega, webhooks de status, posição do motoboy |
| `GeoProvider`   | Google Distance Matrix, Mapbox ou OSRM             | Chave de API e limite de custo                                     |

Ao implementar, valide a assinatura de todo webhook recebido (`routes/webhooks.ts`).
