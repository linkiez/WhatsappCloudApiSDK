import { WhatsAppApiError, WhatsAppValidationError } from './WhatsAppErrors';
import WhatsAppManagementClient from './WhatsAppManagementService';
import { createMockTransport, jsonBodyOf } from './testSupport';

function build(...replies: Parameters<typeof createMockTransport>) {
  const transport = createMockTransport(...replies);
  const client = new WhatsAppManagementClient({ accessToken: 'tok', apiVersion: 'v27.0', requestFn: transport.requestFn });
  return { client, calls: transport.calls };
}

const base = 'https://graph.facebook.com/v27.0';
const number = { countryCode: '55', phoneNumber: '11999990000', verifiedName: 'JCM Metais' };

describe('WhatsAppManagementClient.addPhoneNumber', () => {
  it('should POST the number to the WABA and return the id Meta gave it', async () => {
    const { client, calls } = build({ id: '777' });

    const result = await client.addPhoneNumber('WABA1', number);

    expect(calls[0]?.url).toBe(`${base}/WABA1/phone_numbers`);
    expect(calls[0]?.init.method).toBe('POST');
    expect(jsonBodyOf(calls[0])).toEqual({ cc: '55', phone_number: '11999990000', verified_name: 'JCM Metais' });
    expect(result.phoneNumberId).toBe('777');
  });

  it('should throw an API error when Meta answers without the id', async () => {
    const { client } = build({ success: true });

    await expect(client.addPhoneNumber('WABA1', number)).rejects.toBeInstanceOf(WhatsAppApiError);
  });

  it('should propagate the refusal of Meta', async () => {
    const { client } = build([400, { error: { code: 100, message: 'bad' } }]);

    await expect(client.addPhoneNumber('WABA1', number)).rejects.toBeInstanceOf(WhatsAppApiError);
  });

  it.each([
    ['blank WABA', '', number],
    ['country code with letters', 'WABA1', { ...number, countryCode: '5a' }],
    ['phone number with a plus sign', 'WABA1', { ...number, phoneNumber: '+55119999' }],
    ['blank verified name', 'WABA1', { ...number, verifiedName: '  ' }],
  ])('should refuse %s before calling Meta', async (_label, wabaId, params) => {
    const { client, calls } = build({ id: '1' });

    await expect(client.addPhoneNumber(wabaId, params)).rejects.toBeInstanceOf(WhatsAppValidationError);
    expect(calls).toHaveLength(0);
  });
});

describe('WhatsAppManagementClient.setConversationalAutomation with enable_welcome_message', () => {
  it('should send enable_welcome_message only when informed', async () => {
    const { client, calls } = build({ success: true });

    await client.setConversationalAutomation('555', { enableWelcomeMessage: true, commands: [], prompts: ['Oi'] });
    await client.setConversationalAutomation('555', { prompts: ['Oi'] });

    expect(jsonBodyOf(calls[0])).toEqual({ enable_welcome_message: true, commands: [], prompts: ['Oi'] });
    expect(jsonBodyOf(calls[1])).toEqual({ prompts: ['Oi'] });
  });

  it('should send false too, to turn the welcome message off', async () => {
    const { client, calls } = build({ success: true });

    await client.setConversationalAutomation('555', { enableWelcomeMessage: false });

    expect(jsonBodyOf(calls[0])).toEqual({ enable_welcome_message: false });
  });

  it('should read enable_welcome_message back', async () => {
    const { client } = build({ conversational_automation: { enable_welcome_message: true, commands: [], prompts: [] } });

    const result = await client.getConversationalAutomation('555');

    expect(result.enableWelcomeMessage).toBe(true);
  });
});

describe('WhatsAppManagementClient.listQrLinks image format', () => {
  it('should ask Meta for the image format only when given', async () => {
    const { client, calls } = build({ data: [{ code: 'A', qr_image_url: 'https://x/qr.png' }] });

    const result = await client.listQrLinks('555', { imageFormat: 'PNG' });
    await client.listQrLinks('555');

    expect(new URL(String(calls[0]?.url)).searchParams.get('generate_qr_image')).toBe('PNG');
    expect(new URL(String(calls[1]?.url)).searchParams.has('generate_qr_image')).toBe(false);
    expect(result.links[0]?.qrImageUrl).toBe('https://x/qr.png');
  });

  it('should refuse an unknown format', async () => {
    const { client } = build({ data: [] });

    await expect(client.listQrLinks('555', { imageFormat: 'GIF' as never })).rejects.toBeInstanceOf(WhatsAppValidationError);
  });
});
