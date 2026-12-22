import { WhatsAppApiError, WhatsAppValidationError } from './WhatsAppErrors';
import WhatsAppManagementClient from './WhatsAppManagementService';

import type { JsonValue } from './Json';
import type { WhatsAppRequestFn, WhatsAppRequestInit, WhatsAppResponse } from './WhatsAppRequest';

function mockResponse(statusCode: number, json: JsonValue): WhatsAppResponse {
  return {
    statusCode,
    body: {
      json: async () => json,
      text: async () => JSON.stringify(json),
      arrayBuffer: async () => new ArrayBuffer(0),
    },
  };
}

function setup(statusCode: number, json: JsonValue) {
  const calls: Array<{ url: string; init: WhatsAppRequestInit }> = [];
  const requestFn: WhatsAppRequestFn = async (url, init) => {
    calls.push({ url: String(url), init });
    return mockResponse(statusCode, json);
  };
  const client = new WhatsAppManagementClient({
    accessToken: 'token',
    apiVersion: 'v27.0',
    requestFn,
  });
  return { calls, client };
}

describe('WhatsAppManagementClient account state', () => {
  describe('subscribeApp', () => {
    it('subscribes the app to the WABA', async () => {
      const { calls, client } = setup(200, { success: true });

      const result = await client.subscribeApp({ wabaId: '123' });

      expect(calls[0]?.url).toBe('https://graph.facebook.com/v27.0/123/subscribed_apps');
      expect(calls[0]?.init.method).toBe('POST');
      expect(calls[0]?.init.body).toBeUndefined();
      expect(result.success).toBe(true);
    });

    it('sends the callback override together with the verify token', async () => {
      const { calls, client } = setup(200, { success: true });

      await client.subscribeApp({
        wabaId: '123',
        overrideCallbackUri: 'https://example.com/hook',
        verifyToken: 'secret',
      });

      expect(JSON.parse(String(calls[0]?.init.body))).toEqual({
        override_callback_uri: 'https://example.com/hook',
        verify_token: 'secret',
      });
    });

    it('rejects an override without verify token and a missing WABA id', async () => {
      const { client } = setup(200, { success: true });

      await expect(
        client.subscribeApp({ wabaId: '123', overrideCallbackUri: 'https://example.com/hook' }),
      ).rejects.toBeInstanceOf(WhatsAppValidationError);
      await expect(client.subscribeApp({ wabaId: ' ' })).rejects.toBeInstanceOf(
        WhatsAppValidationError,
      );
    });
  });

  describe('listSubscribedApps', () => {
    it('maps the subscribed apps', async () => {
      const { calls, client } = setup(200, {
        data: [
          {
            whatsapp_business_api_data: { id: '1', link: 'https://l', name: 'JCM' },
            override_callback_uri: 'https://example.com/hook',
          },
          { whatsapp_business_api_data: { id: '2' } },
        ],
      });

      const result = await client.listSubscribedApps({ wabaId: '123' });

      expect(calls[0]?.url).toBe('https://graph.facebook.com/v27.0/123/subscribed_apps');
      expect(calls[0]?.init.method).toBe('GET');
      expect(result.apps).toEqual([
        { id: '1', name: 'JCM', link: 'https://l', overrideCallbackUri: 'https://example.com/hook' },
        { id: '2' },
      ]);
    });

    it('returns an empty list for an unexpected body', async () => {
      const { client } = setup(200, {});
      expect((await client.listSubscribedApps({ wabaId: '123' })).apps).toEqual([]);
    });
  });

  describe('getHealthStatus', () => {
    it('maps the health status of the node and its entities', async () => {
      const { calls, client } = setup(200, {
        id: '123',
        health_status: {
          can_send_message: 'LIMITED',
          entities: [
            {
              entity_type: 'PHONE_NUMBER',
              id: '999',
              can_send_message: 'LIMITED',
              errors: [
                {
                  error_code: 141006,
                  error_description: 'Payment issue',
                  possible_solution: 'Fix the payment method',
                },
              ],
              additional_info: ['info'],
            },
            { entity_type: 'WABA', id: '123', can_send_message: 'AVAILABLE' },
          ],
        },
      });

      const result = await client.getHealthStatus({ nodeId: '123' });

      expect(calls[0]?.url).toBe('https://graph.facebook.com/v27.0/123?fields=health_status');
      expect(result.canSendMessage).toBe('LIMITED');
      expect(result.entities).toEqual([
        {
          entityType: 'PHONE_NUMBER',
          id: '999',
          canSendMessage: 'LIMITED',
          errors: [
            {
              code: 141006,
              description: 'Payment issue',
              possibleSolution: 'Fix the payment method',
            },
          ],
          additionalInfo: ['info'],
        },
        { entityType: 'WABA', id: '123', canSendMessage: 'AVAILABLE', errors: [], additionalInfo: [] },
      ]);
    });

    it('returns no entities when health_status is absent and validates the node id', async () => {
      const { client } = setup(200, { id: '123' });

      const result = await client.getHealthStatus({ nodeId: '123' });
      expect(result.canSendMessage).toBeUndefined();
      expect(result.entities).toEqual([]);
      await expect(client.getHealthStatus({ nodeId: '' })).rejects.toBeInstanceOf(
        WhatsAppValidationError,
      );
    });
  });

  describe('getPhoneNumberState', () => {
    it('maps quality, limit, throughput and display name state', async () => {
      const { calls, client } = setup(200, {
        id: '999',
        display_phone_number: '+55 11 99999-0000',
        status: 'CONNECTED',
        quality_rating: 'GREEN',
        messaging_limit_tier: 'TIER_10K',
        throughput: { level: 'STANDARD' },
        verified_name: 'JCM Metais',
        name_status: 'APPROVED',
      });

      const result = await client.getPhoneNumberState({ phoneNumberId: '999' });

      const url = new URL(calls[0]?.url ?? '');
      expect(url.pathname).toBe('/v27.0/999');
      expect(url.searchParams.get('fields')).toBe(
        'display_phone_number,status,quality_rating,messaging_limit_tier,throughput,verified_name,name_status',
      );
      expect(result).toMatchObject({
        id: '999',
        displayPhoneNumber: '+55 11 99999-0000',
        status: 'CONNECTED',
        qualityRating: 'GREEN',
        messagingLimitTier: 'TIER_10K',
        throughputLevel: 'STANDARD',
        verifiedName: 'JCM Metais',
        nameStatus: 'APPROVED',
      });
    });

    it('falls back to the Business Manager limit field and tolerates missing fields', async () => {
      const { client } = setup(200, {
        id: '999',
        whatsapp_business_manager_messaging_limit: 'TIER_250',
      });

      const result = await client.getPhoneNumberState({ phoneNumberId: '999' });

      expect(result.messagingLimitTier).toBe('TIER_250');
      expect(result.qualityRating).toBeUndefined();
      expect(result.throughputLevel).toBeUndefined();
    });

    it('validates the id and surfaces Graph errors', async () => {
      await expect(
        setup(200, {}).client.getPhoneNumberState({ phoneNumberId: '' }),
      ).rejects.toBeInstanceOf(WhatsAppValidationError);

      const failing = setup(400, { error: { code: 100, fbtrace_id: 'trace' } });
      await expect(failing.client.getPhoneNumberState({ phoneNumberId: '999' })).rejects.toMatchObject(
        { fbtrace_id: 'trace' },
      );
      await expect(failing.client.getPhoneNumberState({ phoneNumberId: '999' })).rejects.toBeInstanceOf(
        WhatsAppApiError,
      );
    });
  });
});

describe('WhatsAppManagementClient getApp', () => {
  it('reads the app of the token with GET /app', async () => {
    const { calls, client } = setup(200, { id: '777', name: 'JCMApp' });

    const result = await client.getApp();

    expect(calls[0]?.url).toBe('https://graph.facebook.com/v27.0/app');
    expect(calls[0]?.init.method).toBe('GET');
    expect(calls[0]?.init.headers).toMatchObject({ Authorization: 'Bearer token' });
    expect(result).toEqual({ id: '777', name: 'JCMApp', raw: { id: '777', name: 'JCMApp' } });
  });

  it('leaves the id undefined when Meta does not send it', async () => {
    const { client } = setup(200, { name: 'x' });

    expect((await client.getApp()).id).toBeUndefined();
  });

  it('maps a Meta refusal to WhatsAppApiError', async () => {
    const { client } = setup(400, { error: { message: 'bad', code: 190 } });

    await expect(client.getApp()).rejects.toBeInstanceOf(WhatsAppApiError);
  });
});
