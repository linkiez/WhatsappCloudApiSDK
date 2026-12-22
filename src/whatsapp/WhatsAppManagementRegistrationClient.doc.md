# Cliente do cadastro do número

## Visão geral

Ciclo de vida do número na WABA: adicionar, verificar, registrar, PIN, nome de exibição e sincronização de coexistência.

## API / Assinatura

`addPhoneNumber`, `requestVerificationCode`, `verifyCode`, `registerPhoneNumber`, `deregisterPhoneNumber`, `setTwoStepPin`, `requestDisplayNameChange`, `syncAppData`.

## Tratamento de erros e casos-limite

O PIN nunca entra em mensagem de erro; `addPhoneNumber` lança `WhatsAppApiError` quando a Meta responde sem o id.

## Dependências e integrações

`WhatsAppManagementAnalyticsClient.ts`, `WhatsAppPhoneAdminTypes.ts`.
