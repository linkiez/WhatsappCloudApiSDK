# Tipos da Groups API

## Visão geral

Parâmetros e resultados de grupos, participantes e pedidos de entrada.

## API / Assinatura

`CreateGroupParams`, `WhatsAppGroup`, `WhatsAppGroupParticipant`, `UpdateGroupParams`, `ListGroupsResult`.

## Tratamento de erros e casos-limite

Participantes podem vir só com BSUID; `WhatsAppGroupPaging.hasNext` indica outra página.

## Dependências e integrações

`WhatsAppGroupsClient.ts`.
