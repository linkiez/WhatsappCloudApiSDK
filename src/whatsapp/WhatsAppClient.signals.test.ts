import { WhatsAppClient } from './WhatsAppClient';
import type { WhatsAppSendMessageParams } from './WhatsAppMessageTypes';
import { createMockTransport, jsonBodyOf } from './testSupport';

function build() {
  const transport = createMockTransport({ messages: [{ id: 'wamid.1' }] });
  const client = new WhatsAppClient({
    accessToken: 'tok',
    apiVersion: 'v27.0',
    phoneNumberId: '555',
    requestFn: transport.requestFn,
  });
  return { client, calls: transport.calls };
}

describe('WhatsAppClient signals and message kinds', () => {
  it('markRead should send status read without typing indicator', async () => {
    const { client, calls } = build();

    await client.markRead('wamid.IN');

    expect(jsonBodyOf(calls[0])).toEqual({
      messaging_product: 'whatsapp',
      status: 'read',
      message_id: 'wamid.IN',
    });
  });

  it('typingIndicator should send status read plus typing_indicator text', async () => {
    const { client, calls } = build();

    await client.typingIndicator('wamid.IN');

    expect(jsonBodyOf(calls[0])).toEqual({
      messaging_product: 'whatsapp',
      status: 'read',
      message_id: 'wamid.IN',
      typing_indicator: { type: 'text' },
    });
  });

  it('should no longer accept the legacy typing message type', () => {
    // @ts-expect-error `typing` was removed: typing_on/typing_off are not valid Cloud API message types
    const legacy: WhatsAppSendMessageParams = { type: 'typing', to: '1', action: 'on' };
    expect(legacy.type).toBe('typing');
  });

  it('should send the voice_call interactive button', async () => {
    const { client, calls } = build();

    await client.sendMessage({
      type: 'interactive',
      to: '5511',
      interactive: {
        type: 'voice_call',
        body: { text: 'Fale conosco' },
        action: { name: 'voice_call', parameters: { display_text: 'Ligar' } },
      },
    });

    expect(jsonBodyOf(calls[0])).toMatchObject({
      type: 'interactive',
      interactive: {
        type: 'voice_call',
        body: { text: 'Fale conosco' },
        action: { name: 'voice_call', parameters: { display_text: 'Ligar' } },
      },
    });
  });

  it('should send a contacts message and a voice note', async () => {
    const { client, calls } = build();

    await client.sendMessage({
      type: 'contacts',
      to: '5511',
      contacts: [{ name: { formatted_name: 'Ana' }, phones: [{ phone: '+5511', wa_id: '5511' }] }],
    });
    await client.sendMessage({ type: 'audio', to: '5511', audio: { id: 'M1', voice: true } });

    expect(jsonBodyOf(calls[0])).toMatchObject({ type: 'contacts', contacts: [{ name: { formatted_name: 'Ana' } }] });
    expect(jsonBodyOf(calls[1])).toMatchObject({ type: 'audio', audio: { id: 'M1', voice: true } });
  });
});
