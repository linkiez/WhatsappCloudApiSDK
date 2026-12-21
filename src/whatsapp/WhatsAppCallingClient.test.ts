import { WhatsAppValidationError } from './WhatsAppErrors';
import WhatsAppCallingClient from './WhatsAppCallingClient';
import { createMockTransport, jsonBodyOf } from './testSupport';

function build(...replies: Parameters<typeof createMockTransport>) {
  const transport = createMockTransport(...replies);
  const client = new WhatsAppCallingClient({
    accessToken: 'tok',
    apiVersion: 'v27.0',
    phoneNumberId: '555',
    requestFn: transport.requestFn,
  });
  return { client, calls: transport.calls };
}

const base = 'https://graph.facebook.com/v27.0';

describe('WhatsAppCallingClient call control', () => {
  it('should start a call with the SDP offer inside session and return the call id', async () => {
    const { client, calls } = build({ messaging_product: 'whatsapp', calls: [{ id: 'wacid.1' }] });

    const result = await client.startCall({ to: '5511', sdpOffer: 'v=0...', bizOpaqueCallbackData: 'ctx-1' });

    expect(calls[0]?.url).toBe(`${base}/555/calls`);
    expect(jsonBodyOf(calls[0])).toEqual({
      messaging_product: 'whatsapp',
      to: '5511',
      action: 'connect',
      session: { sdp_type: 'offer', sdp: 'v=0...' },
      biz_opaque_callback_data: 'ctx-1',
    });
    expect(result.callId).toBe('wacid.1');
  });

  it('should start a call by BSUID and require a recipient and an SDP', async () => {
    const { client, calls } = build({ calls: [{ id: 'wacid.2' }] });

    await client.startCall({ recipient: 'BR.1', sdpOffer: 'v=0' });
    expect(jsonBodyOf(calls[0])['recipient']).toBe('BR.1');
    expect(jsonBodyOf(calls[0])['to']).toBeUndefined();

    await expect(client.startCall({ sdpOffer: 'v=0' })).rejects.toBeInstanceOf(WhatsAppValidationError);
    await expect(client.startCall({ to: '5511', sdpOffer: ' ' })).rejects.toBeInstanceOf(WhatsAppValidationError);
  });

  it('should pre-accept and accept with the SDP answer', async () => {
    const { client, calls } = build({ messaging_product: 'whatsapp', success: true });

    await client.preAccept('wacid.1', 'answer-sdp');
    const accepted = await client.accept('wacid.1', 'answer-sdp', { bizOpaqueCallbackData: 'x' });

    expect(jsonBodyOf(calls[0])).toEqual({
      messaging_product: 'whatsapp',
      call_id: 'wacid.1',
      action: 'pre_accept',
      session: { sdp_type: 'answer', sdp: 'answer-sdp' },
    });
    expect(jsonBodyOf(calls[1])).toMatchObject({ action: 'accept', biz_opaque_callback_data: 'x' });
    expect(accepted.success).toBe(true);
  });

  it('should reject and terminate a call', async () => {
    const { client, calls } = build({ success: true });

    await client.reject('wacid.1');
    await client.terminate('wacid.1');

    expect(jsonBodyOf(calls[0])).toEqual({ messaging_product: 'whatsapp', call_id: 'wacid.1', action: 'reject' });
    expect(jsonBodyOf(calls[1])).toEqual({ messaging_product: 'whatsapp', call_id: 'wacid.1', action: 'terminate' });
    await expect(client.terminate(' ')).rejects.toBeInstanceOf(WhatsAppValidationError);
  });
});

describe('WhatsAppCallingClient settings and permissions', () => {
  it('should update calling settings under the calling key', async () => {
    const { client, calls } = build({ success: true });

    const result = await client.updateCallingSettings({
      status: 'ENABLED',
      call_icon_visibility: 'DEFAULT',
      callback_permission_status: 'ENABLED',
    });

    expect(calls[0]?.url).toBe(`${base}/555/settings`);
    expect(jsonBodyOf(calls[0])).toEqual({
      calling: { status: 'ENABLED', call_icon_visibility: 'DEFAULT', callback_permission_status: 'ENABLED' },
    });
    expect(result.success).toBe(true);
  });

  it('should read calling settings, asking for SIP credentials only on request', async () => {
    const { client, calls } = build({ calling: { status: 'ENABLED', call_permission_mode: 'ALLOW_APPROVED_PERMISSION_ONLY' } });

    const plain = await client.getCallingSettings();
    await client.getCallingSettings({ includeSipCredentials: true });

    expect(calls[0]?.url).toBe(`${base}/555/settings`);
    expect(calls[1]?.url).toBe(`${base}/555/settings?include_sip_credentials=true`);
    expect(plain.settings).toMatchObject({ status: 'ENABLED' });
  });

  it('should read the call permission of a user by phone or BSUID', async () => {
    const { client, calls } = build({
      messaging_product: 'whatsapp',
      permission: { status: 'temporary', expiration_time: 1700000000 },
      actions: [{ action_name: 'start_call', can_perform_action: true, limits: [{ time_period: 'PT24H', max_allowed: 10 }] }],
    });

    const byPhone = await client.getCallPermissions({ userWaId: '5511' });
    await client.getCallPermissions({ recipient: 'BR.1' });

    expect(calls[0]?.url).toBe(`${base}/555/call_permissions?user_wa_id=5511`);
    expect(calls[1]?.url).toBe(`${base}/555/call_permissions?recipient=BR.1`);
    expect(byPhone.permissionStatus).toBe('temporary');
    expect(byPhone.expirationTime).toBe(1700000000);
    expect(byPhone.actions).toEqual([
      { actionName: 'start_call', canPerformAction: true, limits: [{ time_period: 'PT24H', max_allowed: 10 }] },
    ]);
    await expect(client.getCallPermissions({})).rejects.toBeInstanceOf(WhatsAppValidationError);
  });

  it('should send the call permission request as an interactive message', async () => {
    const { client, calls } = build({ messages: [{ id: 'wamid.P' }] });

    const result = await client.sendCallPermissionRequest({ to: '5511', bodyText: 'Podemos ligar para você?' });

    expect(calls[0]?.url).toBe(`${base}/555/messages`);
    expect(jsonBodyOf(calls[0])).toMatchObject({
      messaging_product: 'whatsapp',
      to: '5511',
      type: 'interactive',
      interactive: {
        type: 'call_permission_request',
        body: { text: 'Podemos ligar para você?' },
        action: { name: 'call_permission_request' },
      },
    });
    expect(result.providerMessageId).toBe('wamid.P');
  });
});
