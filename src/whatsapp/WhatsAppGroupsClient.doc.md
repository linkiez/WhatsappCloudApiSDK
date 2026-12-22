# WhatsAppGroupsClient

## Visão geral

Cliente da Groups API com caminhos fixos: criar, listar, alterar, encerrar, convite, participantes e pedidos de entrada.

## API / Assinatura

`createGroup`, `listGroups`, `getGroup`, `updateGroup`, `deleteGroup`, `getInviteLink`, `resetInviteLink`, `removeParticipants`, `listJoinRequests`, `approveJoinRequests`, `rejectJoinRequests`.

## Tratamento de erros e casos-limite

Limites de assunto, descrição e participantes são conferidos antes; `WhatsAppApiError` quando a Meta recusa. `paging` traz `hasNext` (`paging.next` da Meta); o `groupId` entra na rota com `encodeURIComponent`.

## Dependências e integrações

`WhatsAppPhoneBase.ts`, `WhatsAppGroupTypes.ts`.
