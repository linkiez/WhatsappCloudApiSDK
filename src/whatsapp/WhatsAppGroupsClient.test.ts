import { WhatsAppValidationError } from './WhatsAppErrors';
import WhatsAppGroupsClient from './WhatsAppGroupsClient';
import { createMockTransport, jsonBodyOf } from './testSupport';

function build(...replies: Parameters<typeof createMockTransport>) {
  const transport = createMockTransport(...replies);
  const client = new WhatsAppGroupsClient({
    accessToken: 'tok',
    apiVersion: 'v27.0',
    phoneNumberId: '555',
    requestFn: transport.requestFn,
  });
  return { client, calls: transport.calls };
}

const base = 'https://graph.facebook.com/v27.0';

describe('WhatsAppGroupsClient', () => {
  it('should create a group with approval mode on the phone edge', async () => {
    const { client, calls } = build({ messaging_product: 'whatsapp', request_id: 'R1' });

    const result = await client.createGroup({
      subject: 'Clientes',
      description: 'Grupo de clientes',
      joinApprovalMode: 'approval_required',
    });

    expect(calls[0]?.url).toBe(`${base}/555/groups`);
    expect(calls[0]?.init.method).toBe('POST');
    expect(jsonBodyOf(calls[0])).toEqual({
      messaging_product: 'whatsapp',
      subject: 'Clientes',
      description: 'Grupo de clientes',
      join_approval_mode: 'approval_required',
    });
    expect(result.requestId).toBe('R1');
  });

  it('should reject a blank or oversized subject', async () => {
    const { client } = build({});

    await expect(client.createGroup({ subject: ' ' })).rejects.toBeInstanceOf(WhatsAppValidationError);
    await expect(client.createGroup({ subject: 'x'.repeat(129) })).rejects.toBeInstanceOf(WhatsAppValidationError);
  });

  it('should list groups reading data.groups and the cursors', async () => {
    const { client, calls } = build({
      data: { groups: [{ id: 'G1', subject: 'A', created_at: '1700000000' }] },
      paging: { cursors: { after: 'AF' } },
    });

    const result = await client.listGroups({ limit: 25, after: 'X' });

    expect(calls[0]?.url).toBe(`${base}/555/groups?limit=25&after=X`);
    expect(result.groups).toEqual([{ id: 'G1', subject: 'A', createdAt: '1700000000' }]);
    expect(result.paging).toEqual({ after: 'AF', hasNext: false });
  });

  it('should read a group with participants identified by phone or BSUID', async () => {
    const { client, calls } = build({
      id: 'G1',
      subject: 'A',
      description: 'D',
      suspended: false,
      creation_timestamp: '1700000000',
      total_participant_count: 2,
      join_approval_mode: 'auto_approve',
      participants: [{ wa_id: '5511', user_id: 'BR.1' }, { user_id: 'BR.2', username: 'ana' }],
    });

    const group = await client.getGroup('G1');

    expect(new URL(String(calls[0]?.url)).searchParams.get('fields')).toContain('participants');
    expect(group).toMatchObject({
      id: 'G1',
      subject: 'A',
      suspended: false,
      totalParticipantCount: 2,
      joinApprovalMode: 'auto_approve',
    });
    expect(group.participants).toEqual([
      { waId: '5511', userId: 'BR.1' },
      { userId: 'BR.2', username: 'ana' },
    ]);
  });

  it('should update and delete a group', async () => {
    const { client, calls } = build({ success: true });

    const updated = await client.updateGroup('G1', { subject: 'Novo' });
    const deleted = await client.deleteGroup('G1');

    expect(calls[0]?.url).toBe(`${base}/G1`);
    expect(jsonBodyOf(calls[0])).toEqual({ messaging_product: 'whatsapp', subject: 'Novo' });
    expect(calls[1]?.init.method).toBe('DELETE');
    expect(updated.success && deleted.success).toBe(true);
  });

  it('should read and reset the invite link', async () => {
    const { client, calls } = build({ messaging_product: 'whatsapp', invite_link: 'https://chat.whatsapp.com/abc' });

    const current = await client.getInviteLink('G1');
    const reset = await client.resetInviteLink('G1');

    expect(calls[0]?.url).toBe(`${base}/G1/invite_link`);
    expect(calls[0]?.init.method).toBe('GET');
    expect(calls[1]?.init.method).toBe('POST');
    expect(jsonBodyOf(calls[1])).toEqual({ messaging_product: 'whatsapp' });
    expect(current.inviteLink).toBe('https://chat.whatsapp.com/abc');
    expect(reset.inviteLink).toBe('https://chat.whatsapp.com/abc');
  });

  it('should list, approve and reject join requests', async () => {
    const { client, calls } = build(
      { data: [{ join_request_id: 'J1', wa_id: '5511', user_id: 'BR.1', creation_timestamp: '1700000000' }] },
      { messaging_product: 'whatsapp', approved_join_requests: ['J1'], failed_join_requests: [{ join_request_id: 'J2' }] },
      { messaging_product: 'whatsapp', rejected_join_requests: ['J3'] },
    );

    const listed = await client.listJoinRequests('G1');
    const approved = await client.approveJoinRequests('G1', ['J1', 'J2']);
    const rejected = await client.rejectJoinRequests('G1', ['J3']);

    expect(listed.requests).toEqual([{ id: 'J1', waId: '5511', userId: 'BR.1', createdAt: '1700000000' }]);
    expect(calls[1]?.url).toBe(`${base}/G1/join_requests`);
    expect(calls[1]?.init.method).toBe('POST');
    expect(jsonBodyOf(calls[1])).toEqual({ messaging_product: 'whatsapp', join_requests: ['J1', 'J2'] });
    expect(approved).toMatchObject({ succeeded: ['J1'], failed: [{ join_request_id: 'J2' }] });
    expect(calls[2]?.init.method).toBe('DELETE');
    expect(rejected.succeeded).toEqual(['J3']);
  });

  it('should remove participants by phone and by BSUID, at most 8', async () => {
    const { client, calls } = build({ success: true });

    await client.removeParticipants('G1', [{ phone: '5511999' }, { bsuid: 'BR.2' }]);

    expect(calls[0]?.url).toBe(`${base}/G1/participants`);
    expect(calls[0]?.init.method).toBe('DELETE');
    expect(jsonBodyOf(calls[0])).toEqual({
      messaging_product: 'whatsapp',
      participants: [{ user: '5511999' }, { user_id: 'BR.2' }],
    });
    await expect(
      client.removeParticipants('G1', Array.from({ length: 9 }, (_, i) => ({ phone: String(i) }))),
    ).rejects.toBeInstanceOf(WhatsAppValidationError);
    await expect(client.removeParticipants('G1', [])).rejects.toBeInstanceOf(WhatsAppValidationError);
  });
});
