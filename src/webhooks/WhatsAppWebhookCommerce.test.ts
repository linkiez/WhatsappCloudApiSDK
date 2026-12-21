import { parseWebhookBody } from './parseWebhookBody';

function messagesBody(value: Record<string, unknown>) {
  return {
    object: 'whatsapp_business_account',
    entry: [{ id: 'WABA', changes: [{ field: 'messages', value: { messaging_product: 'whatsapp', ...value } }] }],
  };
}

describe('commerce webhook payloads', () => {
  it('should expose the received order with its product items', () => {
    const parsed = parseWebhookBody(
      messagesBody({
        messages: [
          {
            id: 'wamid.O',
            from: '5511',
            type: 'order',
            order: {
              catalog_id: 'CAT1',
              text: 'Entrega amanhã',
              product_items: [
                { product_retailer_id: 'SKU-1', quantity: 2, item_price: 150.5, currency: 'BRL' },
                { product_retailer_id: 'SKU-2', quantity: '1', item_price: '10', currency: 'BRL' },
              ],
            },
          },
        ],
      }),
    );

    const change = parsed.changes[0];
    if (!change?.known || change.field !== 'messages') throw new Error('expected a messages change');
    const order = change.value.messages?.[0]?.order;
    expect(order?.catalog_id).toBe('CAT1');
    expect(order?.product_items?.map((item) => item.product_retailer_id)).toEqual(['SKU-1', 'SKU-2']);
    expect(order?.product_items?.[0]?.item_price).toBe(150.5);
  });

  it('should expose the payment status with reference id, amount and transaction', () => {
    const parsed = parseWebhookBody(
      messagesBody({
        statuses: [
          {
            id: 'wamid.S',
            type: 'payment',
            status: 'captured',
            recipient_id: '5511',
            timestamp: '1722445231',
            payment: {
              reference_id: 'wpr-0001',
              amount: { value: 50000, offset: 100 },
              currency: 'BRL',
              transaction: { id: 'T1', type: 'pix', status: 'success', method: { type: 'pix' } },
            },
          },
        ],
      }),
    );

    const change = parsed.changes[0];
    if (!change?.known || change.field !== 'messages') throw new Error('expected a messages change');
    const status = change.value.statuses?.[0];
    expect(status?.type).toBe('payment');
    expect(status?.status).toBe('captured');
    expect(status?.payment?.reference_id).toBe('wpr-0001');
    expect(status?.payment?.amount?.value).toBe(50000);
    expect(status?.payment?.transaction?.status).toBe('success');
  });
});
