# WhatsAppCallingClient

## Visão geral

Cliente da Calling API: ligar, pré-aceitar, aceitar, recusar, encerrar, pedir permissão e configurar as ligações do número.

## API / Assinatura

`startCall`, `preAccept`, `accept`, `reject`, `terminate`, `sendCallPermissionRequest`, `getCallPermissions`, `getCallingSettings`, `updateCallingSettings`.

## Tratamento de erros e casos-limite

Valida ids e SDP antes da chamada; `WhatsAppApiError` quando a Graph API recusa; o SDP vai no corpo sem ser registrado.

## Dependências e integrações

`WhatsAppPhoneBase.ts`, `WhatsAppCallingTypes.ts`.
