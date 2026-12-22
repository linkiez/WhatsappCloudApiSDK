# Estado da conta (mapeamento)

## Visão geral

Converte as respostas da Graph API de apps inscritos, saúde e número em tipos do SDK.

## API / Assinatura

`PHONE_NUMBER_STATE_FIELDS`, `mapSubscribedApps`, `mapHealthStatus`, `mapPhoneNumberState`.

## Tratamento de erros e casos-limite

Campo ausente fica `undefined`; o corpo bruto não é alterado.

## Dependências e integrações

`WhatsAppManagementTypes.ts`.
