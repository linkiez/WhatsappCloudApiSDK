# Tipos do corpo do webhook

## Visão geral

Mapa dos campos do webhook para o valor de cada um e tipo do corpo já interpretado (`ParsedWhatsAppWebhook`).

## API / Assinatura

`WHATSAPP_WEBHOOK_FIELDS`, `WhatsAppWebhookField`, `ParsedWhatsAppWebhook`, `ParsedWhatsAppWebhookChange`.

## Tratamento de erros e casos-limite

Campo desconhecido vira `UnknownWhatsAppWebhookChange` e preserva o valor bruto.

## Dependências e integrações

`WhatsAppWebhookValues.ts`, `WhatsAppWebhookCommerceTypes.ts`.
