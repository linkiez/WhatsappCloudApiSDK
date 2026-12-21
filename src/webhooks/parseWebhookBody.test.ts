import type { JsonObject } from '../whatsapp/Json';
import { WhatsAppValidationError } from '../whatsapp/WhatsAppErrors';
import { parseWebhookBody } from './parseWebhookBody';

function change(field: string, value: JsonObject): JsonObject {
  return { field, value };
}

describe('parseWebhookBody', () => {
  it('walks every change of every entry in order', () => {
    const result = parseWebhookBody({
      object: 'whatsapp_business_account',
      entry: [
        {
          id: 'waba-1',
          time: 1700000000,
          changes: [
            change('messages', { messaging_product: 'whatsapp', messages: [{ id: 'wamid.1' }] }),
            change('message_template_status_update', { event: 'APPROVED', message_template_id: 1 }),
          ],
        },
        {
          id: 'waba-2',
          changes: [change('phone_number_quality_update', { event: 'FLAGGED' })],
        },
      ],
    });

    expect(result.invalidChanges).toBe(0);
    expect(result.changes.map((c) => [c.entryId, c.field])).toEqual([
      ['waba-1', 'messages'],
      ['waba-1', 'message_template_status_update'],
      ['waba-2', 'phone_number_quality_update'],
    ]);
    expect(result.changes[0]?.entryTime).toBe(1700000000);
    expect(result.changes[2]?.entryTime).toBeUndefined();
    expect(result.changes.every((c) => c.known)).toBe(true);
  });

  it('narrows the value by field', () => {
    const { changes } = parseWebhookBody({
      object: 'whatsapp_business_account',
      entry: [
        {
          id: 'w',
          changes: [change('message_template_status_update', { event: 'REJECTED', reason: 'NONE' })],
        },
      ],
    });

    const first = changes[0];
    if (first?.field === 'message_template_status_update') {
      expect(first.value.event).toBe('REJECTED');
    } else {
      throw new Error('expected message_template_status_update');
    }
  });

  it('keeps unknown fields flagged as not known so the caller can record them', () => {
    const { changes } = parseWebhookBody({
      object: 'whatsapp_business_account',
      entry: [{ id: 'w', changes: [change('brand_new_field', { a: 1 })] }],
    });

    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ field: 'brand_new_field', known: false, value: { a: 1 } });
  });

  it('parses a raw JSON string and raw bytes', () => {
    const payload = {
      object: 'whatsapp_business_account',
      entry: [{ id: 'w', changes: [change('security', { event: 'PIN_CHANGED' })] }],
    };
    const text = JSON.stringify(payload);

    expect(parseWebhookBody(text).changes).toHaveLength(1);
    expect(parseWebhookBody(new TextEncoder().encode(text)).changes).toHaveLength(1);
  });

  it('counts malformed changes and entries instead of dropping the rest of the batch', () => {
    const result = parseWebhookBody({
      object: 'whatsapp_business_account',
      entry: [
        { id: 'w', changes: [{ field: 'messages' }, 'x', { value: {} }, change('security', {})] },
        { changes: [change('security', {})] }, // entry without id: cannot be claimed idempotently
        'not-an-entry',
        { id: 'w3' },
      ],
    });

    expect(result.changes.map((c) => c.field)).toEqual(['security']);
    expect(result.invalidChanges).toBe(5);
  });

  it('rejects payloads that are not WhatsApp Business Account webhooks', () => {
    expect(() => parseWebhookBody('not json')).toThrow(WhatsAppValidationError);
    expect(() => parseWebhookBody([])).toThrow(WhatsAppValidationError);
    expect(() => parseWebhookBody({ object: 'page', entry: [] })).toThrow(WhatsAppValidationError);
    expect(() => parseWebhookBody({ object: 'whatsapp_business_account' })).toThrow(
      WhatsAppValidationError,
    );
  });
});
