# CRUD de modelos

## Visão geral

Cria, lista, lê, altera e apaga modelos de mensagem da WABA.

## API / Assinatura

`createMessageTemplate`, `listMessageTemplates`, `getMessageTemplate`, `updateMessageTemplate`, `deleteMessageTemplate`.

## Tratamento de erros e casos-limite

Corpo conferido antes do envio; recusa da Meta vira `WhatsAppApiError`.

## Dependências e integrações

`WhatsAppManagementBase.ts`, `WhatsAppTemplateTypes.ts`.
