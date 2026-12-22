# Versão da Graph API

## Visão geral

Versão padrão da Graph API e a data em que expira.

## API / Assinatura

`WHATSAPP_GRAPH_API_DEFAULT_VERSION`, `WHATSAPP_GRAPH_API_EXPIRY`, `getGraphApiVersionStatus(version, now?)`, que informa os dias até a expiração.

## Tratamento de erros e casos-limite

Versão expirada ou desconhecida é sinalizada no status (`daysUntilExpiry`), sem lançar.

## Dependências e integrações

Nenhuma.
