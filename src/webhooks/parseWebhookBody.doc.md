# parseWebhookBody

## Visão geral

Interpreta o corpo JSON do webhook em mudanças tipadas, uma por item de `entry[].changes[]`.

## API / Assinatura

`parseWebhookBody(body: JsonValue | string | Uint8Array): ParsedWhatsAppWebhook`.

## Tratamento de erros e casos-limite

`WhatsAppValidationError` quando o corpo não é JSON nem um webhook `whatsapp_business_account`; campo desconhecido não falha, vira mudança desconhecida.

## Dependências e integrações

`WhatsAppWebhookTypes.ts`, `Json.ts`.
