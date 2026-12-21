import { WhatsAppClient } from './WhatsAppClient';
import { createMockTransport, jsonBodyOf } from './testSupport';

function build() {
  const transport = createMockTransport({ messages: [{ id: 'wamid.C' }] });
  const client = new WhatsAppClient({
    accessToken: 'tok',
    apiVersion: 'v27.0',
    phoneNumberId: '555',
    requestFn: transport.requestFn,
  });
  return { client, calls: transport.calls };
}

describe('catalog interactive messages', () => {
  it('should send a single product message with catalog and retailer id', async () => {
    const { client, calls } = build();

    const result = await client.sendMessage({
      type: 'interactive',
      to: '5511',
      interactive: {
        type: 'product',
        body: { text: 'Veja este item' },
        footer: { text: 'JCM' },
        action: { catalog_id: 'CAT1', product_retailer_id: 'SKU-1' },
      },
    });

    expect(result.providerMessageId).toBe('wamid.C');
    expect(calls[0]?.url).toBe('https://graph.facebook.com/v27.0/555/messages');
    expect(jsonBodyOf(calls[0])).toMatchObject({
      type: 'interactive',
      interactive: {
        type: 'product',
        body: { text: 'Veja este item' },
        action: { catalog_id: 'CAT1', product_retailer_id: 'SKU-1' },
      },
    });
  });

  it('should send a multi-product message with a text header and sections', async () => {
    const { client, calls } = build();

    await client.sendMessage({
      type: 'interactive',
      to: '5511',
      interactive: {
        type: 'product_list',
        header: { type: 'text', text: 'Tubos' },
        body: { text: 'Escolha' },
        action: {
          catalog_id: 'CAT1',
          sections: [{ title: 'Inox', product_items: [{ product_retailer_id: 'A' }, { product_retailer_id: 'B' }] }],
        },
      },
    });

    expect(jsonBodyOf(calls[0])).toMatchObject({
      interactive: {
        type: 'product_list',
        header: { type: 'text', text: 'Tubos' },
        action: { sections: [{ title: 'Inox', product_items: [{ product_retailer_id: 'A' }, { product_retailer_id: 'B' }] }] },
      },
    });
  });

  it('should send a catalog message with an optional thumbnail product', async () => {
    const { client, calls } = build();

    await client.sendMessage({
      type: 'interactive',
      to: '5511',
      interactive: {
        type: 'catalog_message',
        body: { text: 'Nosso catálogo' },
        action: { name: 'catalog_message', parameters: { thumbnail_product_retailer_id: 'SKU-9' } },
      },
    });

    expect(jsonBodyOf(calls[0])).toMatchObject({
      interactive: {
        type: 'catalog_message',
        action: { name: 'catalog_message', parameters: { thumbnail_product_retailer_id: 'SKU-9' } },
      },
    });
  });
});
