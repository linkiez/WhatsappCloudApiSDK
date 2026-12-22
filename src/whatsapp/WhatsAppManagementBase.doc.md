# Base dos clientes de gestão

## Visão geral

Credencial, URL da Graph API, requisições JSON/multipart e mapeamento de erro compartilhados pelos clientes de gestão.

## API / Assinatura

`WhatsAppManagementBase` (`graphUrl`, `requestJson`, `requestRaw`, `requestForm`, `ensureSuccess`), `WhatsAppRawResult`.

## Tratamento de erros e casos-limite

Resposta não 2xx vira `WhatsAppApiError`; token ausente ou versão inválida lança `WhatsAppValidationError`.

## Dependências e integrações

`WhatsAppRequest.ts`, `whatsAppUtils.ts`.
