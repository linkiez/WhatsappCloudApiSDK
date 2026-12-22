import WhatsAppBlockClient from './WhatsAppBlockService';
import WhatsAppGroupsClient from './WhatsAppGroupsClient';
import WhatsAppManagementClient from './WhatsAppManagementService';
import { createMockTransport } from './testSupport';

const base = 'https://graph.facebook.com/v27.0';

function options(...replies: Parameters<typeof createMockTransport>) {
  const transport = createMockTransport(...replies);
  return {
    calls: transport.calls,
    options: { accessToken: 'tok', phoneNumberId: '555', apiVersion: 'v27.0', requestFn: transport.requestFn },
  };
}

describe('list paging exposes hasNext', () => {
  it('should flag another page of groups when Meta sends paging.next', async () => {
    const { options: o } = options({
      data: { groups: [{ id: 'g1' }] },
      paging: { cursors: { after: 'A' }, next: 'https://graph.facebook.com/next' },
    });

    const result = await new WhatsAppGroupsClient(o).listGroups({ limit: 1 });

    expect(result.paging).toEqual({ after: 'A', hasNext: true });
  });

  it('should flag another page of blocked users when Meta sends paging.next', async () => {
    const { options: o } = options({
      data: [{ wa_id: '1' }],
      paging: { cursors: { after: 'A' }, next: 'https://graph.facebook.com/next' },
    });

    const result = await new WhatsAppBlockClient(o).listBlockedUsers();

    expect(result.paging).toEqual({ after: 'A', hasNext: true });
  });

  it('should send the after cursor when listing templates and expose hasNext', async () => {
    const { options: o, calls } = options({
      data: [{ id: '1', name: 'a' }],
      paging: { cursors: { after: 'B' }, next: 'https://graph.facebook.com/next' },
    });
    const client = new WhatsAppManagementClient({ accessToken: o.accessToken, apiVersion: o.apiVersion, requestFn: o.requestFn });

    const result = await client.listMessageTemplates({ wabaId: 'W', limit: 10, after: 'A' });

    expect(new URL(String(calls[0]?.url)).searchParams.get('after')).toBe('A');
    expect(result.paging?.hasNext).toBe(true);
    expect(result.paging?.cursors?.after).toBe('B');
  });

  it('should report hasNext false on the last page of templates', async () => {
    const { options: o } = options({ data: [], paging: { cursors: { after: 'B' } } });
    const client = new WhatsAppManagementClient({ accessToken: o.accessToken, apiVersion: o.apiVersion, requestFn: o.requestFn });

    expect((await client.listMessageTemplates({ wabaId: 'W' })).paging?.hasNext).toBe(false);
  });
});

describe('ids in the path are URL-encoded', () => {
  it('should encode the group id', async () => {
    const { options: o, calls } = options({ invite_link: 'x' });

    await new WhatsAppGroupsClient(o).getInviteLink('a/b?c');

    expect(calls[0]?.url).toBe(`${base}/a%2Fb%3Fc/invite_link`);
  });

  it('should encode the QR code in the delete path', async () => {
    const { options: o, calls } = options({ success: true });
    const client = new WhatsAppManagementClient({ accessToken: o.accessToken, apiVersion: o.apiVersion, requestFn: o.requestFn });

    await client.deleteQrLink('555', 'a/b');

    expect(calls[0]?.url).toBe(`${base}/555/message_qrdls/a%2Fb`);
  });

  it('should encode the template id when deleting by id', async () => {
    const { options: o, calls } = options({ success: true });
    const client = new WhatsAppManagementClient({ accessToken: o.accessToken, apiVersion: o.apiVersion, requestFn: o.requestFn });

    await client.unpauseTemplate('12/3');

    expect(calls[0]?.url).toBe(`${base}/12%2F3/unpause`);
  });
});
