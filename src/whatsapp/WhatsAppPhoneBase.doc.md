# Base dos clientes do número

## Visão geral

Base dos clientes de envio e bloqueio: credencial, `phoneNumberId` e transporte.

## API / Assinatura

`WhatsAppPhoneBase`, `WhatsAppPhoneClientOptions`.

## Tratamento de erros e casos-limite

Token ou `phoneNumberId` em branco lança `WhatsAppValidationError`.

## Dependências e integrações

`WhatsAppManagementBase.ts`.
