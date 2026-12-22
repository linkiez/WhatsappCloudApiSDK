# Cliente do estado da conta

## Visão geral

Lê qualidade, limite, restrições e saúde do número e da WABA, e inscreve o app.

## API / Assinatura

`getPhoneNumberState`, `getHealthStatus`, `listSubscribedApps`, `subscribeApp`, `getApp()` (`GET /app`: o app que emitiu o token, útil para achar o id do app dos uploads; sem recusa da Meta devolve `id`/`name` quando existirem).

## Tratamento de erros e casos-limite

Id em branco lança `WhatsAppValidationError`; recusa da Meta vira `WhatsAppApiError`.

## Dependências e integrações

`WhatsAppManagementBase.ts`, `WhatsAppManagementAccountState.ts`.
