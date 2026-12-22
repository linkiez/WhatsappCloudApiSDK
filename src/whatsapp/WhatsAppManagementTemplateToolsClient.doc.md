# Ferramentas de modelos

## Visão geral

Biblioteca de modelos, prévias de autenticação, arquivamento e reativação de modelos.

## API / Assinatura

`listLibraryTemplates`, `createTemplateFromLibrary`, `previewAuthenticationTemplates`, `archiveTemplates`, `unarchiveTemplates`, `unpauseTemplate`.

## Tratamento de erros e casos-limite

Parâmetros fora dos limites lançam `WhatsAppValidationError`.

## Dependências e integrações

`WhatsAppManagementFlowsClient.ts`, `WhatsAppTemplateTypes.ts`.
