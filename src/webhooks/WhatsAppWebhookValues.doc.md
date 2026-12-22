# Valores dos campos do webhook

## Visão geral

Forma do `value` de cada campo do webhook (mensagens, status, modelos, conta, número, grupos, ligações, cadastro incorporado).

## API / Assinatura

`MessagesChangeValue`, `WhatsAppInboundMessage`, `WhatsAppMessageStatus`, `WhatsAppWebhookError` e os valores dos demais campos.

## Tratamento de erros e casos-limite

Campos opcionais não vêm em todo evento; `OpenString` aceita valores novos da Meta sem quebrar a compilação.

## Dependências e integrações

`WhatsAppWebhookCommerceTypes.ts`.
