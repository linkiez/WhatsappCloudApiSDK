# CRUD de modelos

## Visão geral

Cria, lista, lê, altera e apaga modelos de mensagem da WABA.

## API / Assinatura

`createMessageTemplate`, `listMessageTemplates`, `getMessageTemplate`, `updateMessageTemplate`, `deleteMessageTemplate`.

## Tratamento de erros e casos-limite

Corpo conferido antes do envio; recusa da Meta vira `WhatsAppApiError`. `listMessageTemplates` aceita o cursor `after` e devolve `paging.hasNext` (`true` quando a Meta envia `paging.next`). Ids na rota (modelo por id) vão com `encodeURIComponent`.

## Dependências e integrações

`WhatsAppManagementBase.ts`, `WhatsAppTemplateTypes.ts`.
