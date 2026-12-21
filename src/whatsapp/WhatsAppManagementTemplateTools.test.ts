import { WhatsAppValidationError } from './WhatsAppErrors';
import WhatsAppManagementClient from './WhatsAppManagementService';
import { createMockTransport, jsonBodyOf } from './testSupport';

function build(...replies: Parameters<typeof createMockTransport>) {
  const transport = createMockTransport(...replies);
  const client = new WhatsAppManagementClient({
    accessToken: 'tok',
    apiVersion: 'v27.0',
    requestFn: transport.requestFn,
  });
  return { client, calls: transport.calls };
}

describe('template body extras', () => {
  it('should send TTL, optimization spec and tracking opt-out on create', async () => {
    const { client, calls } = build({ id: '1', status: 'PENDING', category: 'MARKETING' });

    await client.createMessageTemplate('W1', {
      name: 'promo',
      language: 'pt_BR',
      category: 'MARKETING',
      components: [{ type: 'BODY', text: 'Oi' }],
      message_send_ttl_seconds: 600,
      cta_url_link_tracking_opted_out: true,
      optimization_spec: {
        bid_amount: 120,
        bid_strategy: 'LOWEST_COST_WITH_BID_CAP',
        bid_country_multiplier_overrides: { BR: 1.5 },
      },
    });

    expect(jsonBodyOf(calls[0])).toMatchObject({
      message_send_ttl_seconds: 600,
      cta_url_link_tracking_opted_out: true,
      optimization_spec: { bid_amount: 120, bid_strategy: 'LOWEST_COST_WITH_BID_CAP' },
    });
  });
});

describe('template library', () => {
  it('should browse the library on the root edge with filters', async () => {
    const { client, calls } = build({
      data: [{ name: 'order_confirm', language: 'pt_BR', category: 'UTILITY', topic: 'ORDER', usecase: 'ORDER_DETAILS' }],
      paging: { cursors: { after: 'A' } },
    });

    const result = await client.listLibraryTemplates({ search: 'pedido', language: 'pt_BR', topic: 'ORDER', limit: 5 });

    expect(calls[0]?.url).toBe(
      'https://graph.facebook.com/v27.0/message_template_library?search=pedido&topic=ORDER&language=pt_BR&limit=5',
    );
    expect(result.templates[0]).toMatchObject({ name: 'order_confirm', category: 'UTILITY', topic: 'ORDER' });
    expect(result.paging?.cursors?.after).toBe('A');
  });

  it('should create a template from the library sending button inputs as a JSON string', async () => {
    const { client, calls } = build({ id: '9', status: 'APPROVED', category: 'UTILITY' });

    await client.createTemplateFromLibrary('W1', {
      name: 'my_order',
      language: 'pt_BR',
      category: 'UTILITY',
      libraryTemplateName: 'order_confirm',
      libraryTemplateButtonInputs: [{ type: 'URL', url: { base_url: 'https://x.com/{{1}}' } }],
      libraryTemplateBodyInputs: { add_contact_number: true },
    });

    expect(calls[0]?.url).toBe('https://graph.facebook.com/v27.0/W1/message_templates');
    expect(jsonBodyOf(calls[0])).toEqual({
      name: 'my_order',
      language: 'pt_BR',
      category: 'UTILITY',
      library_template_name: 'order_confirm',
      library_template_button_inputs: JSON.stringify([{ type: 'URL', url: { base_url: 'https://x.com/{{1}}' } }]),
      library_template_body_inputs: { add_contact_number: true },
    });
  });

  it('should require the library template name', async () => {
    const { client } = build({});
    await expect(
      client.createTemplateFromLibrary('W1', { name: 'a', language: 'pt_BR', category: 'UTILITY', libraryTemplateName: ' ' }),
    ).rejects.toBeInstanceOf(WhatsAppValidationError);
  });
});

describe('authentication template previews, archive and unpause', () => {
  it('should request authentication previews', async () => {
    const { client, calls } = build({ data: [{ body: { text: '{{1}} é seu código' } }] });

    const result = await client.previewAuthenticationTemplates({
      wabaId: 'W1',
      languages: ['pt_BR', 'en_US'],
      addSecurityRecommendation: true,
      codeExpirationMinutes: 10,
      buttonTypes: ['OTP'],
    });

    expect(calls[0]?.url).toBe(
      'https://graph.facebook.com/v27.0/W1/message_template_previews?category=AUTHENTICATION&language=pt_BR%2Cen_US&add_security_recommendation=true&code_expiration_minutes=10&button_types=OTP',
    );
    expect(result.previews).toHaveLength(1);
  });

  it('should archive templates and report failures', async () => {
    const { client, calls } = build({ archived_templates: ['1'], failed_templates: { '2': 'not found' } });

    const result = await client.archiveTemplates('W1', ['1', '2']);

    expect(calls[0]?.url).toBe('https://graph.facebook.com/v27.0/W1/message_templates/archive');
    expect(jsonBodyOf(calls[0])).toEqual({ hsm_ids: ['1', '2'] });
    expect(result).toMatchObject({ changed: ['1'], failed: { '2': 'not found' } });
  });

  it('should unarchive templates and reject more than 100 ids', async () => {
    const { client, calls } = build({ unarchived_templates: ['1'], failed_templates: {} });

    const result = await client.unarchiveTemplates('W1', ['1']);

    expect(calls[0]?.url).toBe('https://graph.facebook.com/v27.0/W1/message_templates/unarchive');
    expect(result.changed).toEqual(['1']);
    await expect(
      client.archiveTemplates('W1', Array.from({ length: 101 }, (_, i) => String(i))),
    ).rejects.toBeInstanceOf(WhatsAppValidationError);
  });

  it('should unpause a template by id', async () => {
    const { client, calls } = build({ success: true });

    const result = await client.unpauseTemplate('77');

    expect(calls[0]?.url).toBe('https://graph.facebook.com/v27.0/77/unpause');
    expect(calls[0]?.init.method).toBe('POST');
    expect(result.success).toBe(true);
  });
});
