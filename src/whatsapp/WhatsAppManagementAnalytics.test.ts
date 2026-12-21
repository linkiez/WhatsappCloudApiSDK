import { WhatsAppValidationError } from './WhatsAppErrors';
import WhatsAppManagementClient from './WhatsAppManagementService';
import { createMockTransport } from './testSupport';

function build(...replies: Parameters<typeof createMockTransport>) {
  const transport = createMockTransport(...replies);
  const client = new WhatsAppManagementClient({ accessToken: 'tok', apiVersion: 'v27.0', requestFn: transport.requestFn });
  return { client, calls: transport.calls };
}

function fieldsOf(url: string | undefined): string {
  return new URL(String(url)).searchParams.get('fields') ?? '';
}

describe('WABA analytics', () => {
  it('should request messaging analytics with the field-expansion syntax', async () => {
    const { client, calls } = build({
      analytics: { granularity: 'DAY', data_points: [{ start: 1, end: 2, sent: 3, delivered: 3 }] },
      id: 'W1',
    });

    const result = await client.getAnalytics({
      wabaId: 'W1',
      start: 1700000000,
      end: 1700086400,
      granularity: 'DAY',
      phoneNumbers: ['15550001111'],
      productTypes: [0, 2],
      countryCodes: ['BR'],
    });

    expect(String(calls[0]?.url)).toContain('https://graph.facebook.com/v27.0/W1?');
    expect(fieldsOf(calls[0]?.url)).toBe(
      'analytics.start(1700000000).end(1700086400).granularity(DAY).phone_numbers([15550001111]).product_types([0,2]).country_codes(["BR"])',
    );
    expect(result.dataPoints).toEqual([{ start: 1, end: 2, sent: 3, delivered: 3 }]);
  });

  it('should request pricing analytics with metrics and dimensions', async () => {
    const { client, calls } = build({ pricing_analytics: { data: [{ data_points: [{ cost: 1 }] }] }, id: 'W1' });

    const result = await client.getPricingAnalytics({
      wabaId: 'W1',
      start: 10,
      end: 20,
      granularity: 'DAILY',
      metricTypes: ['COST', 'VOLUME'],
      dimensions: ['PRICING_CATEGORY', 'COUNTRY'],
    });

    expect(fieldsOf(calls[0]?.url)).toBe(
      'pricing_analytics.start(10).end(20).granularity(DAILY).metric_types(["COST","VOLUME"]).dimensions(["PRICING_CATEGORY","COUNTRY"])',
    );
    expect(result.dataPoints).toEqual([{ cost: 1 }]);
  });

  it('should request template analytics on the edge with at most 10 templates', async () => {
    const { client, calls } = build({ data: [{ granularity: 'DAILY', data_points: [{ template_id: '1', sent: 5 }] }] });

    const result = await client.getTemplateAnalytics({
      wabaId: 'W1',
      start: 10,
      end: 20,
      templateIds: ['1', '2'],
      metricTypes: ['SENT', 'READ'],
      productType: 'MARKETING_MESSAGES_LITE_API',
      useWabaTimezone: true,
    });

    const url = new URL(String(calls[0]?.url));
    expect(url.pathname).toBe('/v27.0/W1/template_analytics');
    expect(url.searchParams.get('start')).toBe('10');
    expect(url.searchParams.get('granularity')).toBe('DAILY');
    expect(url.searchParams.get('template_ids')).toBe('[1,2]');
    expect(url.searchParams.get('metric_types')).toBe('SENT,READ');
    expect(url.searchParams.get('product_type')).toBe('MARKETING_MESSAGES_LITE_API');
    expect(url.searchParams.get('use_waba_timezone')).toBe('true');
    expect(result.dataPoints).toEqual([{ template_id: '1', sent: 5 }]);

    await expect(
      client.getTemplateAnalytics({
        wabaId: 'W1',
        start: 1,
        end: 2,
        templateIds: Array.from({ length: 11 }, (_, i) => String(i)),
      }),
    ).rejects.toBeInstanceOf(WhatsAppValidationError);
  });

  it('should reject an inverted period', async () => {
    const { client } = build({});
    await expect(
      client.getAnalytics({ wabaId: 'W1', start: 20, end: 10, granularity: 'DAY' }),
    ).rejects.toBeInstanceOf(WhatsAppValidationError);
  });
});
