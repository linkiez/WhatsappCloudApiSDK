# Tipos de pagamento

## Visão geral

`order_details` e `order_status` do Payments API Brasil (Pix, boleto, link, cartão), com valores em BRL.

## API / Assinatura

`WhatsAppOrderDetailsInteractive`, `WhatsAppOrderDetailsOrder`, `WhatsAppOrderItem`, `WhatsAppPaymentSetting`, `WhatsAppBrlAmount`.

## Tratamento de erros e casos-limite

Valores em centavos com `offset: 100` (R$ 12,34 é `1234`); a validação é feita no envio.

## Dependências e integrações

`WhatsAppInteractiveTypes.ts`.
