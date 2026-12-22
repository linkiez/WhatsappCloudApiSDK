# WhatsAppBlockClient

## Visão geral

Bloqueia, desbloqueia e lista usuários do número (`/<PHONE_ID>/block_users`).

## API / Assinatura

`blockUsers`, `unblockUsers` e `listBlockedUsers` de `WhatsAppBlockClient`.

## Tratamento de erros e casos-limite

Falhas parciais voltam em `failed` de `WhatsAppBlockResult`; `listBlockedUsers` expõe `paging.hasNext`; o bloqueio só vale para quem escreveu nas últimas 24 h.

## Dependências e integrações

`WhatsAppPhoneBase.ts`, `WhatsAppBlockTypes.ts`.
