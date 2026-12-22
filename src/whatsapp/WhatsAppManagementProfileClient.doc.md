# Cliente do perfil do número

## Visão geral

Perfil comercial, automação da conversa (boas-vindas, comandos e frases sugeridas) e links com QR code.

## API / Assinatura

`getProfile`, `updateProfile`, `getConversationalAutomation`, `setConversationalAutomation`, `createQrLink`, `listQrLinks`, `updateQrLink`, `deleteQrLink`.

## Tratamento de erros e casos-limite

Limites da Meta (about 139, endereço 256, 30 comandos, 4 frases, mensagem do QR 140) lançam `WhatsAppValidationError`; lista informada, mesmo vazia, substitui a da Meta; o código do QR vai na rota com `encodeURIComponent`.

## Dependências e integrações

`WhatsAppManagementRegistrationClient.ts`, `WhatsAppPhoneAdminTypes.ts`.
