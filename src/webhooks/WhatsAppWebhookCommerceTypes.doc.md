# Tipos de webhook de comércio

## Visão geral

Tipos do pedido recebido (`order`) e do status de pagamento que a Meta envia no campo `messages`.

## API / Assinatura

`WhatsAppInboundOrder`, `WhatsAppInboundOrderItem`, `WhatsAppPaymentTransaction`, `WhatsAppPaymentStatusPayload`.

## Tratamento de erros e casos-limite

Campos que a Meta pode omitir são opcionais; valores numéricos podem chegar como texto.

## Dependências e integrações

`WhatsAppWebhookValues.ts`.
