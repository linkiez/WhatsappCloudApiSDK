# Validação de cobrança do Payments API

## Visão geral

Confere as regras que a Meta aplica em `order_details` e `order_status` antes do envio, para que uma cobrança malformada falhe sem chamar a Graph API.

## API / Assinatura

`assertValidCommerceInteractive(interactive)`.

## Tratamento de erros e casos-limite

Lança `WhatsAppValidationError` para `reference_id` fora do formato (1 a 60 caracteres), valor em centavos inválido, `total_amount` zero, configuração de pagamento inválida ou subtotal diferente da soma dos itens. `order_status` só tem o `reference_id` conferido.

## Dependências e integrações

`WhatsAppPaymentMessageTypes.ts`.
