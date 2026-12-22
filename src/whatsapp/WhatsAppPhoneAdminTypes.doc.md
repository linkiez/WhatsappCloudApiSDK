# Tipos da administração do número

## Visão geral

Perfil, automação da conversa, QR links, cadastro e sincronização de dados do número.

## API / Assinatura

`AddPhoneNumberParams`, `WhatsAppBusinessProfile`, `SetConversationalAutomationParams`, `ListQrLinksParams`, `WhatsAppQrLink`, `WhatsAppSuccessResult`.

## Tratamento de erros e casos-limite

`WhatsAppSuccessResult.success` é `false` quando a Meta não confirma.

## Dependências e integrações

`WhatsAppManagementProfileClient.ts`, `WhatsAppManagementRegistrationClient.ts`.
