# Cliente de Flows da gestão

## Visão geral

Cria, altera, publica, deprecia, apaga e lista Flows e envia os ativos.

## API / Assinatura

`createFlow`, `updateFlow`, `uploadFlowAssets`, `publishFlow`, `deprecateFlow`, `deleteFlow`, `listFlows`, `getFlow`.

## Tratamento de erros e casos-limite

A Meta só deixa alterar ou apagar Flow em rascunho; recusa da Meta vira `WhatsAppApiError`.

## Dependências e integrações

`WhatsAppManagementTemplatesClient.ts`, `WhatsAppFlowTypes.ts`.
