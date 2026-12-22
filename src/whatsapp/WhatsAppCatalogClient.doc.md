# WhatsAppCatalogClient

## Visão geral

Lê o catálogo de Commerce ligado à conta: produtos, catálogo conectado ao número e configurações de comércio.

## API / Assinatura

`listCatalogProducts`, `getCommerceSettings`, `findConnectedCatalogId`, `updateCommerceSettings`, `DEFAULT_CATALOG_PRODUCT_FIELDS`.

## Tratamento de erros e casos-limite

Produto sem `id` é descartado; preço numérico vira texto; número sem catálogo (a Meta devolve o id do próprio número) resulta em `catalogId: null`; `limit` inválido lança `WhatsAppValidationError`.

## Dependências e integrações

`WhatsAppManagementBase.ts`, `WhatsAppCatalogTypes.ts`.
