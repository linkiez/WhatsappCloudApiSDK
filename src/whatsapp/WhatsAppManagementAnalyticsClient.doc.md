# Cliente de analytics

## Visão geral

Consulta analytics de conversa, preços e métricas de modelo da WABA.

## API / Assinatura

`getAnalytics`, `getPricingAnalytics`, `getTemplateAnalytics`.

## Tratamento de erros e casos-limite

WABA em branco ou período sem `start` antes de `end` (segundos Unix) lança `WhatsAppValidationError`.

## Dependências e integrações

`WhatsAppManagementAccountStateClient.ts`, `WhatsAppAnalyticsTypes.ts`.
