import { WhatsAppApiError, WhatsAppValidationError } from './WhatsAppErrors';
import WhatsAppManagementClient from './WhatsAppManagementService';
import { createMockTransport, jsonBodyOf } from './testSupport';

function build(...replies: Parameters<typeof createMockTransport>) {
  const transport = createMockTransport(...replies);
  const client = new WhatsAppManagementClient({ accessToken: 'tok', apiVersion: 'v27.0', requestFn: transport.requestFn });
  return { client, calls: transport.calls };
}

const base = 'https://graph.facebook.com/v27.0';

describe('registration and verification', () => {
  it('should request a verification code by SMS or voice', async () => {
    const { client, calls } = build({ success: true });

    const result = await client.requestVerificationCode('555', { codeMethod: 'SMS', language: 'pt_BR' });

    expect(calls[0]?.url).toBe(`${base}/555/request_code`);
    expect(jsonBodyOf(calls[0])).toEqual({ code_method: 'SMS', language: 'pt_BR' });
    expect(result.success).toBe(true);
    await expect(client.requestVerificationCode('555', { codeMethod: 'FAX' as never, language: 'pt_BR' })).rejects.toBeInstanceOf(
      WhatsAppValidationError,
    );
  });

  it('should verify the code', async () => {
    const { client, calls } = build({ success: true });

    await client.verifyCode('555', '123456');

    expect(calls[0]?.url).toBe(`${base}/555/verify_code`);
    expect(jsonBodyOf(calls[0])).toEqual({ code: '123456' });
  });

  it('should register with a 6-digit PIN without echoing the PIN in errors', async () => {
    const { client, calls } = build({ success: true });

    await client.registerPhoneNumber('555', '654321');

    expect(calls[0]?.url).toBe(`${base}/555/register`);
    expect(jsonBodyOf(calls[0])).toEqual({ messaging_product: 'whatsapp', pin: '654321' });

    const error = await client.registerPhoneNumber('555', '12ab').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(WhatsAppValidationError);
    expect(String((error as Error).message)).not.toContain('12ab');
  });

  it('should not expose the PIN when the Graph API refuses it', async () => {
    const { client } = build([400, { error: { code: 133016, message: 'Account register limit' } }]);

    const error = await client.registerPhoneNumber('555', '654321').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(WhatsAppApiError);
    expect(JSON.stringify(error)).not.toContain('654321');
    expect((error as WhatsAppApiError).message).not.toContain('654321');
  });

  it('should deregister and set the two-step PIN on the phone node', async () => {
    const { client, calls } = build({ success: true });

    await client.deregisterPhoneNumber('555');
    await client.setTwoStepPin('555', '111222');

    expect(calls[0]?.url).toBe(`${base}/555/deregister`);
    expect(calls[0]?.init.method).toBe('POST');
    expect(calls[1]?.url).toBe(`${base}/555`);
    expect(jsonBodyOf(calls[1])).toEqual({ pin: '111222' });
  });

  it('should request a display name change through the query string', async () => {
    const { client, calls } = build({ success: true });

    await client.requestDisplayNameChange('555', 'JCM Metais');

    expect(calls[0]?.url).toBe(`${base}/555?new_display_name=JCM+Metais`);
    expect(calls[0]?.init.method).toBe('POST');
    await expect(client.requestDisplayNameChange('555', ' ')).rejects.toBeInstanceOf(WhatsAppValidationError);
  });
});

describe('business profile and conversational automation', () => {
  it('should read the profile mapping fields', async () => {
    const { client, calls } = build({
      data: [{ about: 'Aço', email: 'a@b.com', websites: ['https://x.com'], profile_picture_url: 'https://p', vertical: 'OTHER', messaging_product: 'whatsapp' }],
    });

    const { profile } = await client.getProfile('555');

    expect(calls[0]?.url).toContain(`${base}/555/whatsapp_business_profile?fields=`);
    expect(new URL(String(calls[0]?.url)).searchParams.get('fields')).toBe(
      'about,address,description,email,profile_picture_url,websites,vertical',
    );
    expect(profile).toMatchObject({ about: 'Aço', email: 'a@b.com', websites: ['https://x.com'], profilePictureUrl: 'https://p', vertical: 'OTHER' });
  });

  it('should update the profile with the picture handle', async () => {
    const { client, calls } = build({ success: true });

    const result = await client.updateProfile('555', {
      about: 'Sobre',
      websites: ['https://x.com'],
      profilePictureHandle: '4::abc',
    });

    expect(jsonBodyOf(calls[0])).toEqual({
      messaging_product: 'whatsapp',
      about: 'Sobre',
      websites: ['https://x.com'],
      profile_picture_handle: '4::abc',
    });
    expect(result.success).toBe(true);
    await expect(client.updateProfile('555', { about: 'x'.repeat(140) })).rejects.toBeInstanceOf(WhatsAppValidationError);
  });

  it('should set and read conversational automation', async () => {
    const { client, calls } = build({ success: true }, { conversational_automation: { prompts: ['Oi'], commands: [{ command_name: 'ajuda', command_description: 'Ajuda' }] } });

    await client.setConversationalAutomation('555', {
      commands: [{ name: 'ajuda', description: 'Ajuda' }],
      prompts: ['Oi'],
    });
    const read = await client.getConversationalAutomation('555');

    expect(calls[0]?.url).toBe(`${base}/555/conversational_automation`);
    expect(jsonBodyOf(calls[0])).toEqual({
      commands: [{ command_name: 'ajuda', command_description: 'Ajuda' }],
      prompts: ['Oi'],
    });
    expect(new URL(String(calls[1]?.url)).searchParams.get('fields')).toBe('conversational_automation');
    expect(read).toMatchObject({ prompts: ['Oi'], commands: [{ name: 'ajuda', description: 'Ajuda' }] });
  });

  it('should enforce automation limits', async () => {
    const { client } = build({});

    await expect(client.setConversationalAutomation('555', { prompts: ['1', '2', '3', '4', '5'] })).rejects.toBeInstanceOf(
      WhatsAppValidationError,
    );
    await expect(client.setConversationalAutomation('555', { prompts: ['x'.repeat(81)] })).rejects.toBeInstanceOf(
      WhatsAppValidationError,
    );
    await expect(
      client.setConversationalAutomation('555', { commands: [{ name: 'x'.repeat(33), description: 'd' }] }),
    ).rejects.toBeInstanceOf(WhatsAppValidationError);
  });
});

describe('QR links', () => {
  it('should create, list, update and delete QR links', async () => {
    const { client, calls } = build(
      { code: 'C1', prefilled_message: 'Oi', deep_link_url: 'https://wa.me/message/C1', qr_image_url: 'https://qr' },
      { data: [{ code: 'C1', prefilled_message: 'Oi', deep_link_url: 'https://wa.me/message/C1' }] },
      { code: 'C1', prefilled_message: 'Novo', deep_link_url: 'https://wa.me/message/C1' },
      { success: true },
    );

    const created = await client.createQrLink('555', { prefilledMessage: 'Oi', imageFormat: 'PNG' });
    const listed = await client.listQrLinks('555');
    const updated = await client.updateQrLink('555', 'C1', 'Novo');
    const deleted = await client.deleteQrLink('555', 'C1');

    expect(calls[0]?.url).toBe(`${base}/555/message_qrdls`);
    expect(jsonBodyOf(calls[0])).toEqual({ prefilled_message: 'Oi', generate_qr_image: 'PNG' });
    expect(created).toMatchObject({ code: 'C1', deepLinkUrl: 'https://wa.me/message/C1', qrImageUrl: 'https://qr' });
    expect(calls[1]?.init.method).toBe('GET');
    expect(listed.links).toHaveLength(1);
    expect(jsonBodyOf(calls[2])).toEqual({ code: 'C1', prefilled_message: 'Novo' });
    expect(updated.prefilledMessage).toBe('Novo');
    expect(calls[3]?.url).toBe(`${base}/555/message_qrdls/C1`);
    expect(calls[3]?.init.method).toBe('DELETE');
    expect(deleted.success).toBe(true);
    await expect(client.createQrLink('555', { prefilledMessage: 'x'.repeat(141) })).rejects.toBeInstanceOf(
      WhatsAppValidationError,
    );
  });
});
