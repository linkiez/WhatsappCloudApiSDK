import { WhatsAppClient } from './WhatsAppClient';
import { WhatsAppValidationError } from './WhatsAppErrors';
import { createMockTransport, jsonBodyOf } from './testSupport';

function build() {
  const transport = createMockTransport({ messages: [{ id: 'wamid.M', message_status: 'accepted' }] });
  const client = new WhatsAppClient({
    accessToken: 'tok',
    apiVersion: 'v27.0',
    phoneNumberId: '555',
    requestFn: transport.requestFn,
  });
  return { client, calls: transport.calls };
}

describe('interactive flow message', () => {
  it('should send the flow action with navigate payload', async () => {
    const { client, calls } = build();

    await client.sendMessage({
      type: 'interactive',
      to: '5511',
      interactive: {
        type: 'flow',
        body: { text: 'Responda a pesquisa' },
        action: {
          name: 'flow',
          parameters: {
            flow_message_version: '3',
            flow_id: 'F1',
            flow_cta: 'Abrir',
            flow_token: 'tok-1',
            flow_action: 'navigate',
            flow_action_payload: { screen: 'WELCOME', data: { nome: 'Ana' } },
          },
        },
      },
    });

    expect(jsonBodyOf(calls[0])).toMatchObject({
      type: 'interactive',
      interactive: {
        type: 'flow',
        action: {
          name: 'flow',
          parameters: { flow_id: 'F1', flow_action_payload: { screen: 'WELCOME', data: { nome: 'Ana' } } },
        },
      },
    });
  });
});

describe('WhatsAppClient.sendMarketingMessage', () => {
  it('should post the template to /marketing_messages with the bid multiplier and activity sharing', async () => {
    const { client, calls } = build();

    const result = await client.sendMarketingMessage({
      to: '5511',
      template: { name: 'promo', language: { code: 'pt_BR' } },
      bidSpec: { perMessageBidMultiplier: 1.5 },
      messageActivitySharing: true,
    });

    expect(calls[0]?.url).toBe('https://graph.facebook.com/v27.0/555/marketing_messages');
    expect(jsonBodyOf(calls[0])).toEqual({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: '5511',
      type: 'template',
      template: { name: 'promo', language: { code: 'pt_BR' } },
      bid_spec: { per_message_bid_multiplier: 1.5 },
      message_activity_sharing: true,
    });
    expect(result.providerMessageId).toBe('wamid.M');
  });

  it('should address a BSUID recipient and omit optional fields', async () => {
    const { client, calls } = build();

    await client.sendMarketingMessage({
      recipient: 'BR.1',
      template: { name: 'promo', language: { code: 'pt_BR' }, components: [] },
    });

    const body = jsonBodyOf(calls[0]);
    expect(body['recipient']).toBe('BR.1');
    expect(body['to']).toBeUndefined();
    expect(body['bid_spec']).toBeUndefined();
    expect(body['message_activity_sharing']).toBeUndefined();
  });

  it('should reject a non positive multiplier and a missing recipient', async () => {
    const { client } = build();
    const template = { name: 'promo', language: { code: 'pt_BR' } };

    await expect(
      client.sendMarketingMessage({ to: '5511', template, bidSpec: { perMessageBidMultiplier: 0 } }),
    ).rejects.toBeInstanceOf(WhatsAppValidationError);
    await expect(client.sendMarketingMessage({ template })).rejects.toBeInstanceOf(WhatsAppValidationError);
  });
});
