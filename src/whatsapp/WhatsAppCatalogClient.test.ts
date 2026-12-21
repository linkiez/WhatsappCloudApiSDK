import WhatsAppCatalogClient from './WhatsAppCatalogClient';
import { WhatsAppApiError, WhatsAppValidationError } from './WhatsAppErrors';
import { createMockTransport } from './testSupport';

function build(...replies: Parameters<typeof createMockTransport>) {
  const transport = createMockTransport(...replies);
  const client = new WhatsAppCatalogClient({
    accessToken: 'tok',
    apiVersion: 'v27.0',
    requestFn: transport.requestFn,
  });
  return { client, calls: transport.calls };
}

const base = 'https://graph.facebook.com/v27.0';

describe('WhatsAppCatalogClient.listCatalogProducts', () => {
  it('should GET the products edge with default fields and map products and paging', async () => {
    const { client, calls } = build({
      data: [
        { id: '1', retailer_id: 'SKU-1', name: 'Tubo', price: 'R$ 300,00', currency: 'BRL', availability: 'in stock' },
        { id: '2', retailer_id: 'SKU-2' },
        { name: 'sem id' },
      ],
      paging: { cursors: { before: 'B', after: 'A' }, next: 'https://graph.facebook.com/next' },
    });

    const result = await client.listCatalogProducts('CAT1');

    expect(calls[0]?.init.method).toBe('GET');
    expect(calls[0]?.init.headers).toMatchObject({ Authorization: 'Bearer tok' });
    const url = new URL(String(calls[0]?.url));
    expect(`${url.origin}${url.pathname}`).toBe(`${base}/CAT1/products`);
    expect(url.searchParams.get('fields')).toBe(
      'id,retailer_id,name,description,price,currency,availability,image_url,url',
    );
    expect(url.searchParams.has('limit')).toBe(false);
    expect(result.products).toEqual([
      { id: '1', retailer_id: 'SKU-1', name: 'Tubo', price: 'R$ 300,00', currency: 'BRL', availability: 'in stock' },
      { id: '2', retailer_id: 'SKU-2' },
    ]);
    expect(result.paging).toEqual({ before: 'B', after: 'A', hasNext: true });
  });

  it('should send limit, after cursor and custom fields', async () => {
    const { client, calls } = build({ data: [] });

    const result = await client.listCatalogProducts('CAT1', { limit: 25, after: 'A1', fields: ['id', 'name'] });

    const url = new URL(String(calls[0]?.url));
    expect(url.searchParams.get('limit')).toBe('25');
    expect(url.searchParams.get('after')).toBe('A1');
    expect(url.searchParams.get('fields')).toBe('id,name');
    expect(result.products).toEqual([]);
    expect(result.paging).toBeUndefined();
  });

  it.each([[''], ['  ']])('should reject a blank catalogId %j', async (catalogId) => {
    const { client, calls } = build({ data: [] });

    await expect(client.listCatalogProducts(catalogId)).rejects.toThrow(WhatsAppValidationError);
    expect(calls).toHaveLength(0);
  });

  it.each([[0], [-1], [1.5]])('should reject limit %p', async (limit) => {
    const { client } = build({ data: [] });

    await expect(client.listCatalogProducts('CAT1', { limit })).rejects.toThrow('limit');
  });

  it('should map a Graph error to WhatsAppApiError', async () => {
    const { client } = build([400, { error: { message: 'Unsupported get request', code: 100 } }]);

    await expect(client.listCatalogProducts('CAT1')).rejects.toBeInstanceOf(WhatsAppApiError);
  });
});
