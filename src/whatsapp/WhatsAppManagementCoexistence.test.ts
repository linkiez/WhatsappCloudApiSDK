import { WhatsAppValidationError } from './WhatsAppErrors';
import { buildEmbeddedSignupExtras } from './WhatsAppEmbeddedSignup';
import WhatsAppManagementClient from './WhatsAppManagementService';
import { createMockTransport, jsonBodyOf } from './testSupport';

describe('coexistence', () => {
  it('should request the contacts sync and the history sync of an onboarded number', async () => {
    const transport = createMockTransport({ messaging_product: 'whatsapp', request_id: 'REQ1' });
    const client = new WhatsAppManagementClient({
      accessToken: 'tok',
      apiVersion: 'v27.0',
      requestFn: transport.requestFn,
    });

    const state = await client.syncAppData('555', 'smb_app_state_sync');
    await client.syncAppData('555', 'history');

    expect(transport.calls[0]?.url).toBe('https://graph.facebook.com/v27.0/555/smb_app_data');
    expect(transport.calls[0]?.init.method).toBe('POST');
    expect(jsonBodyOf(transport.calls[0])).toEqual({ messaging_product: 'whatsapp', sync_type: 'smb_app_state_sync' });
    expect(jsonBodyOf(transport.calls[1])).toMatchObject({ sync_type: 'history' });
    expect(state.requestId).toBe('REQ1');
  });

  it('should validate the phone number id and the sync type', async () => {
    const client = new WhatsAppManagementClient({ accessToken: 'tok', apiVersion: 'v27.0' });

    await expect(client.syncAppData(' ', 'history')).rejects.toBeInstanceOf(WhatsAppValidationError);
    await expect(client.syncAppData('555', 'other' as never)).rejects.toBeInstanceOf(WhatsAppValidationError);
  });
});

describe('buildEmbeddedSignupExtras', () => {
  it('should add the coexistence feature type to the Embedded Signup extras', () => {
    expect(buildEmbeddedSignupExtras({ featureType: 'whatsapp_business_app_onboarding' })).toEqual({
      setup: {},
      featureType: 'whatsapp_business_app_onboarding',
      sessionInfoVersion: '3',
    });
  });

  it('should omit the feature type for the standard signup', () => {
    expect(buildEmbeddedSignupExtras()).toEqual({ setup: {}, sessionInfoVersion: '3' });
  });
});
