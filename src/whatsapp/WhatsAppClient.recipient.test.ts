import { WhatsAppClient } from './WhatsAppClient';
import { WhatsAppValidationError } from './WhatsAppErrors';

import type { WhatsAppRequestFn, WhatsAppRequestInit } from './WhatsAppRequest';

function createClient(calls: WhatsAppRequestInit[]): WhatsAppClient {
  const requestFn: WhatsAppRequestFn = async (_url, init) => {
    calls.push(init);
    return {
      statusCode: 200,
      body: {
        json: async () => ({ messages: [{ id: 'wamid.X' }] }),
        text: async () => '',
        arrayBuffer: async () => new ArrayBuffer(0),
      },
    };
  };

  return new WhatsAppClient({
    apiVersion: 'v27.0',
    phoneNumberId: '123',
    accessToken: 'token',
    requestFn,
  });
}

function bodyOf(call: WhatsAppRequestInit | undefined): Record<string, unknown> {
  return JSON.parse(String(call?.body)) as Record<string, unknown>;
}

describe('WhatsAppClient recipient, callback data and signals', () => {
  it('should address a BSUID contact with recipient and no to', async () => {
    const calls: WhatsAppRequestInit[] = [];

    await createClient(calls).sendMessage({
      type: 'text',
      recipient: 'BR.1234567890',
      text: { body: 'Olá' },
    });

    const body = bodyOf(calls[0]);
    expect(body.recipient).toBe('BR.1234567890');
    expect(body).not.toHaveProperty('to');
  });

  it('should require to or recipient', async () => {
    const calls: WhatsAppRequestInit[] = [];

    await expect(
      createClient(calls).sendMessage({
        type: 'text',
        text: { body: 'Olá' },
      }),
    ).rejects.toThrow(WhatsAppValidationError);
    expect(calls).toHaveLength(0);
  });

  it('should send biz_opaque_callback_data when given', async () => {
    const calls: WhatsAppRequestInit[] = [];

    await createClient(calls).sendMessage({
      type: 'text',
      to: '5511999999999',
      bizOpaqueCallbackData: 'chat:42',
      text: { body: 'Olá' },
    });

    expect(bodyOf(calls[0]).biz_opaque_callback_data).toBe('chat:42');
  });

  it('should omit biz_opaque_callback_data when absent', async () => {
    const calls: WhatsAppRequestInit[] = [];

    await createClient(calls).sendMessage({
      type: 'text',
      to: '5511999999999',
      text: { body: 'Olá' },
    });

    expect(bodyOf(calls[0])).not.toHaveProperty('biz_opaque_callback_data');
  });

  it('should send the voice flag of an audio message', async () => {
    const calls: WhatsAppRequestInit[] = [];

    await createClient(calls).sendMessage({
      type: 'audio',
      to: '5511999999999',
      audio: { id: 'media-1', voice: true },
    });

    expect(bodyOf(calls[0]).audio).toEqual({ id: 'media-1', voice: true });
  });

  it('should send the typing indicator together with the read receipt', async () => {
    const calls: WhatsAppRequestInit[] = [];

    await createClient(calls).sendMessage({
      type: 'mark_as_read',
      message_id: 'wamid.IN',
      typingIndicator: { type: 'text' },
    });

    expect(bodyOf(calls[0])).toEqual({
      messaging_product: 'whatsapp',
      status: 'read',
      message_id: 'wamid.IN',
      typing_indicator: { type: 'text' },
    });
  });

  it('should keep the plain read receipt without typing indicator', async () => {
    const calls: WhatsAppRequestInit[] = [];

    await createClient(calls).sendMessage({
      type: 'mark_as_read',
      message_id: 'wamid.IN',
    });

    expect(bodyOf(calls[0])).toEqual({
      messaging_product: 'whatsapp',
      status: 'read',
      message_id: 'wamid.IN',
    });
  });
});
