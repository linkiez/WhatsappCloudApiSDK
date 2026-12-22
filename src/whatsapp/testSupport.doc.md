# Apoio aos testes

## Visão geral

Transporte simulado que responde com respostas enfileiradas e registra as chamadas.

## API / Assinatura

`createMockTransport(...replies)`, `jsonBodyOf(call)`, `CapturedCall`.

## Tratamento de erros e casos-limite

Só para testes; fica fora do build (`tsconfig.build.json`).

## Dependências e integrações

`WhatsAppRequest.ts`.
