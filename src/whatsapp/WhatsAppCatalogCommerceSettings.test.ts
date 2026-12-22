import WhatsAppCatalogClient from './WhatsAppCatalogClient';
import { WhatsAppApiError, WhatsAppValidationError } from './WhatsAppErrors';
import { createMockTransport, jsonBodyOf } from './testSupport';

function build(...replies: Parameters<typeof createMockTransport>) {
  const transport = createMockTransport(...replies);
  const client = new WhatsAppCatalogClient({ accessToken: 'tok', apiVersion: 'v27.0', requestFn: transport.requestFn });
  return { client, calls: transport.calls };
}

const base = 'https://graph.facebook.com/v27.0';

describe('WhatsAppCatalogClient commerce settings', () => {
  it('should read the settings of the number', async () => {
    const { client, calls } = build({ data: [{ id: 'CAT1', is_cart_enabled: true, is_catalog_visible: false }] });

    const result = await client.getCommerceSettings('555');

    expect(calls[0]?.url).toBe(`${base}/555/whatsapp_commerce_settings`);
    expect(calls[0]?.init.method).toBe('GET');
    expect(result).toMatchObject({ catalogId: 'CAT1', isCartEnabled: true, isCatalogVisible: false });
  });

  it('should read no catalog when Meta answers with the id of the number itself or with nothing', async () => {
    const own = build({ data: [{ id: '555' }] });
    const empty = build({ data: [] });

    expect((await own.client.getCommerceSettings('555')).catalogId).toBeNull();
    expect((await empty.client.getCommerceSettings('555')).catalogId).toBeNull();
  });

  it('should find the connected catalog id', async () => {
    const { client } = build({ data: [{ id: 'CAT1' }] }, { data: [{ id: '555' }] });

    expect(await client.findConnectedCatalogId('555')).toBe('CAT1');
    expect(await client.findConnectedCatalogId('555')).toBeNull();
  });

  it('should update the cart and catalog visibility', async () => {
    const { client, calls } = build({ success: true });

    const result = await client.updateCommerceSettings('555', { isCartEnabled: true, isCatalogVisible: false });

    expect(calls[0]?.url).toBe(`${base}/555/whatsapp_commerce_settings`);
    expect(calls[0]?.init.method).toBe('POST');
    expect(jsonBodyOf(calls[0])).toEqual({ is_cart_enabled: true, is_catalog_visible: false });
    expect(result.success).toBe(true);
  });

  it('should send only the field that changed', async () => {
    const { client, calls } = build({ success: true });

    await client.updateCommerceSettings('555', { isCartEnabled: false });

    expect(jsonBodyOf(calls[0])).toEqual({ is_cart_enabled: false });
  });

  it('should refuse an empty update and a blank number', async () => {
    const { client, calls } = build({ success: true });

    await expect(client.updateCommerceSettings('555', {})).rejects.toBeInstanceOf(WhatsAppValidationError);
    await expect(client.getCommerceSettings(' ')).rejects.toBeInstanceOf(WhatsAppValidationError);
    expect(calls).toHaveLength(0);
  });

  it('should propagate the refusal of Meta', async () => {
    const { client } = build([403, { error: { code: 200, message: 'no' } }]);

    await expect(client.getCommerceSettings('555')).rejects.toBeInstanceOf(WhatsAppApiError);
  });
});

describe('WhatsAppCatalogClient.listCatalogProducts numeric price', () => {
  it('should keep a price Meta sends as a number', async () => {
    const { client } = build({ data: [{ id: '1', price: 300 }, { id: '2', price: 0 }, { id: '3', price: 'R$ 5,00' }] });

    const result = await client.listCatalogProducts('CAT1');

    expect(result.products.map((p) => p.price)).toEqual(['300', '0', 'R$ 5,00']);
  });
});
