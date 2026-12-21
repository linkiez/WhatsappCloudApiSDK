import { WhatsAppClient } from './WhatsAppClient';
import { WhatsAppValidationError } from './WhatsAppErrors';
import type { WhatsAppOrderDetailsInteractive } from './WhatsAppPaymentMessageTypes';
import { createMockTransport, jsonBodyOf } from './testSupport';

function build() {
  const transport = createMockTransport({ messages: [{ id: 'wamid.P' }] });
  const client = new WhatsAppClient({
    accessToken: 'tok',
    apiVersion: 'v27.0',
    phoneNumberId: '555',
    requestFn: transport.requestFn,
  });
  return { client, calls: transport.calls };
}

function orderDetails(
  overrides: Partial<WhatsAppOrderDetailsInteractive['action']['parameters']> = {},
): WhatsAppOrderDetailsInteractive {
  return {
    type: 'order_details',
    body: { text: 'Cobrança do orçamento 10' },
    action: {
      name: 'review_and_pay',
      parameters: {
        reference_id: 'wpr-0001',
        type: 'digital-goods',
        payment_type: 'br',
        currency: 'BRL',
        total_amount: { value: 50000, offset: 100 },
        payment_settings: [
          {
            type: 'pix_dynamic_code',
            pix_dynamic_code: {
              code: '000201...',
              merchant_name: 'JCM',
              key: '39580525000189',
              key_type: 'CNPJ',
              flow_type: 'COPYPASTE',
            },
          },
        ],
        ...overrides,
      },
    },
  };
}

async function send(client: WhatsAppClient, interactive: WhatsAppOrderDetailsInteractive) {
  return client.sendMessage({ type: 'interactive', to: '5511', interactive });
}

describe('order_details', () => {
  it('should send a simplified Pix charge', async () => {
    const { client, calls } = build();

    const result = await send(client, orderDetails());

    expect(result.providerMessageId).toBe('wamid.P');
    expect(jsonBodyOf(calls[0])).toMatchObject({
      type: 'interactive',
      interactive: {
        type: 'order_details',
        action: {
          name: 'review_and_pay',
          parameters: {
            reference_id: 'wpr-0001',
            payment_type: 'br',
            currency: 'BRL',
            total_amount: { value: 50000, offset: 100 },
            payment_settings: [{ type: 'pix_dynamic_code', pix_dynamic_code: { key_type: 'CNPJ' } }],
          },
        },
      },
    });
  });

  it('should send boleto, payment link and card payment settings', async () => {
    const { client, calls } = build();

    await send(
      client,
      orderDetails({
        payment_settings: [
          { type: 'boleto', boleto: { digitable_line: '0339902694' } },
          { type: 'payment_link', payment_link: { uri: 'https://pay.example/x' } },
          { type: 'offsite_card_pay', offsite_card_pay: { last_four_digits: '5235', credential_id: 'C1' } },
        ],
      }),
    );

    const parameters = (jsonBodyOf(calls[0]).interactive as { action: { parameters: { payment_settings: unknown } } })
      .action.parameters;
    expect(parameters.payment_settings).toEqual([
      { type: 'boleto', boleto: { digitable_line: '0339902694' } },
      { type: 'payment_link', payment_link: { uri: 'https://pay.example/x' } },
      { type: 'offsite_card_pay', offsite_card_pay: { last_four_digits: '5235', credential_id: 'C1' } },
    ]);
  });

  it('should send an itemized order whose total adds up', async () => {
    const { client, calls } = build();

    await send(
      client,
      orderDetails({
        total_amount: { value: 51500, offset: 100 },
        order: {
          status: 'pending',
          catalog_id: 'CAT1',
          items: [
            { retailer_id: 'A', name: 'Tubo', amount: { value: 30000, offset: 100 }, quantity: 1 },
            { retailer_id: 'B', name: 'Curva', amount: { value: 12000, offset: 100 }, sale_amount: { value: 10000, offset: 100 }, quantity: 2 },
          ],
          subtotal: { value: 50000, offset: 100 },
          tax: { value: 0, offset: 100 },
          shipping: { value: 2000, offset: 100, description: 'Frete' },
          discount: { value: 500, offset: 100, description: 'Desconto' },
        },
      }),
    );

    expect(calls).toHaveLength(1);
  });

  it.each([
    ['blank', ''],
    ['too long', 'a'.repeat(61)],
    ['invalid characters', 'ref 1/2'],
  ])('should reject a %s reference_id before calling Meta', async (_label, referenceId) => {
    const { client, calls } = build();

    await expect(send(client, orderDetails({ reference_id: referenceId }))).rejects.toThrow(
      WhatsAppValidationError,
    );
    expect(calls).toHaveLength(0);
  });

  it('should reject a total that does not match the order breakdown', async () => {
    const { client, calls } = build();

    await expect(
      send(
        client,
        orderDetails({
          total_amount: { value: 99999, offset: 100 },
          order: {
            status: 'pending',
            items: [{ retailer_id: 'A', name: 'Tubo', amount: { value: 50000, offset: 100 }, quantity: 1 }],
            subtotal: { value: 50000, offset: 100 },
            tax: { value: 0, offset: 100 },
          },
        }),
      ),
    ).rejects.toThrow('total_amount');
    expect(calls).toHaveLength(0);
  });

  it('should reject a subtotal that differs from the items', async () => {
    const { client } = build();

    await expect(
      send(
        client,
        orderDetails({
          order: {
            status: 'pending',
            items: [{ retailer_id: 'A', name: 'Tubo', amount: { value: 40000, offset: 100 }, quantity: 1 }],
            subtotal: { value: 50000, offset: 100 },
            tax: { value: 0, offset: 100 },
          },
        }),
      ),
    ).rejects.toThrow('subtotal');
  });

  it('should reject a payment setting without the object named by its type', async () => {
    const { client } = build();

    await expect(
      send(client, orderDetails({ payment_settings: [{ type: 'boleto' } as never] })),
    ).rejects.toThrow('boleto');
  });

  it('should reject a zero total_amount', async () => {
    const { client } = build();

    await expect(send(client, orderDetails({ total_amount: { value: 0, offset: 100 } }))).rejects.toThrow(
      'total_amount',
    );
  });

  it('should reject an amount that is not a positive integer in centavos', async () => {
    const { client } = build();

    await expect(
      send(client, orderDetails({ total_amount: { value: 10.5, offset: 100 } })),
    ).rejects.toThrow('total_amount');
    await expect(
      send(client, orderDetails({ total_amount: { value: 1000, offset: 10 as never } })),
    ).rejects.toThrow('total_amount');
  });
});

describe('order_status', () => {
  it('should send the captured payment and processing order status', async () => {
    const { client, calls } = build();

    await client.sendMessage({
      type: 'interactive',
      to: '5511',
      interactive: {
        type: 'order_status',
        body: { text: 'Pagamento confirmado' },
        action: {
          name: 'review_order',
          parameters: {
            reference_id: 'wpr-0001',
            order: { status: 'processing' },
            payment: { status: 'captured', timestamp: 1722445231 },
          },
        },
      },
    });

    expect(jsonBodyOf(calls[0])).toMatchObject({
      interactive: {
        type: 'order_status',
        action: {
          name: 'review_order',
          parameters: {
            reference_id: 'wpr-0001',
            order: { status: 'processing' },
            payment: { status: 'captured', timestamp: 1722445231 },
          },
        },
      },
    });
  });

  it('should reject an invalid reference_id', async () => {
    const { client } = build();

    await expect(
      client.sendMessage({
        type: 'interactive',
        to: '5511',
        interactive: {
          type: 'order_status',
          body: { text: 'x' },
          action: { name: 'review_order', parameters: { reference_id: '', payment: { status: 'captured' } } },
        },
      }),
    ).rejects.toThrow(WhatsAppValidationError);
  });
});
