# Cliente OAuth (troca do código)

## Visão geral

Troca o `code` de curta duração do cadastro incorporado por um access token (`GET /{versão}/oauth/access_token`). Não recebe token: ele é o produto da chamada.

## API / Assinatura

`new WhatsAppOAuthClient({ apiVersion, baseUrl?, requestFn? })` (`apiVersion` obrigatório) e `exchangeOAuthCode({ clientId, clientSecret, code, redirectUri })` → `{ accessToken, tokenType?, expiresIn? }`. Tipos em `WhatsAppOAuthTypes.ts`.

## Tratamento de erros e casos-limite

- Campo em branco: `WhatsAppValidationError`, sem chamar a Meta.
- Resposta não 2xx: `WhatsAppApiError` com `statusCode`, campos do erro da Graph e `raw` já sem o segredo, o código e o `redirect_uri`.
- 2xx sem `access_token`: `WhatsAppApiError` com `statusCode` 2xx e sem `raw`.
- Falha de transporte: `WhatsAppApiError` sem `statusCode` e sem `cause` (a mensagem original pode citar a URL).
- Como o segredo vai na query string, nenhum caminho de erro inclui a URL; os testes cobrem isso.

## Dependências e integrações

`WhatsAppRequest.ts`, `WhatsAppErrors.ts`, `whatsAppUtils.ts`.
