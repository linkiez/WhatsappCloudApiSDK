# verifyWebhookSignature

## Visão geral

Confere a assinatura `X-Hub-Signature-256` (HMAC SHA-256 com o segredo do app) sobre o corpo bruto.

## API / Assinatura

`verifyWebhookSignature({ rawBody, signatureHeader, appSecret }: VerifyWebhookSignatureParams): boolean`.

## Tratamento de erros e casos-limite

Comparação em tempo constante; cabeçalho ausente ou malformado retorna `false`; segredo vazio lança `WhatsAppValidationError`.

## Dependências e integrações

`node:crypto`.
