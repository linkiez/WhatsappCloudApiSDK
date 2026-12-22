import { WhatsAppApiError, WhatsAppValidationError } from './WhatsAppErrors';
import WhatsAppBlockClient from './WhatsAppBlockService';
import { createMockTransport, jsonBodyOf } from './testSupport';

function build(...replies: Parameters<typeof createMockTransport>) {
  const transport = createMockTransport(...replies);
  const client = new WhatsAppBlockClient({
    accessToken: 'tok',
    apiVersion: 'v27.0',
    phoneNumberId: '555',
    requestFn: transport.requestFn,
  });
  return { client, calls: transport.calls };
}

describe('WhatsAppBlockClient', () => {
  it('should block by phone and by BSUID using the right keys', async () => {
    const { client, calls } = build({
      messaging_product: 'whatsapp',
      block_users: {
        added_users: [
          { input: '+5511999999999', wa_id: '5511999999999' },
          { input: 'BR.123', user_id: 'BR.123' },
        ],
      },
    });

    const result = await client.blockUsers([{ phone: '+5511999999999' }, { bsuid: 'BR.123' }]);

    expect(calls[0]?.url).toBe('https://graph.facebook.com/v27.0/555/block_users');
    expect(calls[0]?.init.method).toBe('POST');
    expect(jsonBodyOf(calls[0])).toEqual({
      messaging_product: 'whatsapp',
      block_users: [{ user: '+5511999999999' }, { user_id: 'BR.123' }],
    });
    expect(result.changed).toEqual([
      { input: '+5511999999999', waId: '5511999999999' },
      { input: 'BR.123', userId: 'BR.123' },
    ]);
    expect(result.failed).toEqual([]);
  });

  it('should unblock with DELETE', async () => {
    const { client, calls } = build({
      block_users: { removed_users: [{ input: '+5511', wa_id: '5511' }] },
    });

    const result = await client.unblockUsers([{ phone: '+5511' }]);

    expect(calls[0]?.init.method).toBe('DELETE');
    expect(result.changed).toEqual([{ input: '+5511', waId: '5511' }]);
  });

  it('should keep per-user failures when Meta answers a mixed result with an error status', async () => {
    const { client } = build([
      400,
      {
        error: { code: 139100, message: 'Failed to block' },
        block_users: {
          added_users: [{ input: '+5511', wa_id: '5511' }],
          failed_users: [
            {
              input: '+5522',
              errors: [{ message: 'not allowed', code: 139101, error_data: { details: 'No chat in 24h' } }],
            },
          ],
        },
      },
    ]);

    const result = await client.blockUsers([{ phone: '+5511' }, { phone: '+5522' }]);

    expect(result.changed).toHaveLength(1);
    expect(result.failed).toEqual([
      { input: '+5522', errors: [{ code: 139101, message: 'not allowed', details: 'No chat in 24h' }] },
    ]);
  });

  it('should throw when an error status carries no per-user result', async () => {
    const { client } = build([401, { error: { code: 190, message: 'expired' } }]);

    await expect(client.blockUsers([{ phone: '+5511' }])).rejects.toBeInstanceOf(WhatsAppApiError);
  });

  it('should reject empty and oversized lists', async () => {
    const { client } = build({});

    await expect(client.blockUsers([])).rejects.toBeInstanceOf(WhatsAppValidationError);
    const many = Array.from({ length: 1001 }, (_, i) => ({ phone: `+55${i}` }));
    await expect(client.blockUsers(many)).rejects.toBeInstanceOf(WhatsAppValidationError);
  });

  it('should list blocked users with cursors', async () => {
    const { client, calls } = build({
      data: [
        { messaging_product: 'whatsapp', wa_id: '5511' },
        { messaging_product: 'whatsapp', user_id: 'BR.9' },
      ],
      paging: { cursors: { after: 'A', before: 'B' } },
    });

    const result = await client.listBlockedUsers({ limit: 50, after: 'X' });

    expect(calls[0]?.url).toBe('https://graph.facebook.com/v27.0/555/block_users?limit=50&after=X');
    expect(calls[0]?.init.method).toBe('GET');
    expect(result.users).toEqual([{ waId: '5511' }, { userId: 'BR.9' }]);
    expect(result.paging).toEqual({ after: 'A', before: 'B', hasNext: false });
  });
});
