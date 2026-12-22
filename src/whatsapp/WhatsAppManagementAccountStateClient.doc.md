# Cliente do estado da conta

## Visão geral

Lê qualidade, limite, restrições e saúde do número e da WABA, e inscreve o app.

## API / Assinatura

`getPhoneNumberState`, `getHealthStatus`, `listSubscribedApps`, `subscribeApp`.

## Tratamento de erros e casos-limite

Id em branco lança `WhatsAppValidationError`; recusa da Meta vira `WhatsAppApiError`.

## Dependências e integrações

`WhatsAppManagementBase.ts`, `WhatsAppManagementAccountState.ts`.
