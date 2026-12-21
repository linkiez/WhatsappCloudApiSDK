import { WhatsAppApiError } from './WhatsAppErrors';

describe('WhatsAppApiError', () => {
  const graphError = {
    error: {
      message: 'Message undeliverable',
      type: 'OAuthException',
      code: 131026,
      error_subcode: 2494073,
      fbtrace_id: 'A1b2C3d4',
      error_data: { messaging_product: 'whatsapp', details: 'Message undeliverable' },
    },
  };

  it('extracts every Graph error field', () => {
    const error = new WhatsAppApiError('WhatsApp Graph API request failed', {
      statusCode: 400,
      raw: graphError,
    });

    expect(error.message).toBe('WhatsApp Graph API request failed');
    expect(error.statusCode).toBe(400);
    expect(error.errorCode).toBe(131026);
    expect(error.errorSubcode).toBe(2494073);
    expect(error.errorType).toBe('OAuthException');
    expect(error.graphMessage).toBe('Message undeliverable');
    expect(error.fbtrace_id).toBe('A1b2C3d4');
    expect(error.error_data).toEqual({
      messaging_product: 'whatsapp',
      details: 'Message undeliverable',
    });
  });

  it('prefers explicit options over the extracted values', () => {
    const error = new WhatsAppApiError('failed', {
      raw: graphError,
      errorCode: 1,
      errorSubcode: 2,
    });

    expect(error.errorCode).toBe(1);
    expect(error.errorSubcode).toBe(2);
  });

  it('leaves Graph fields undefined when the body is not a Graph error', () => {
    const error = new WhatsAppApiError('failed', { statusCode: 502, raw: 'bad gateway' });

    expect(error.errorCode).toBeUndefined();
    expect(error.fbtrace_id).toBeUndefined();
    expect(error.error_data).toBeUndefined();
    expect(error.graphMessage).toBeUndefined();
    expect(error.errorType).toBeUndefined();
  });

  it('ignores fields with unexpected types', () => {
    const error = new WhatsAppApiError('failed', {
      raw: { error: { message: 1, fbtrace_id: 5, type: false, error_data: 'x' } },
    });

    expect(error.graphMessage).toBeUndefined();
    expect(error.fbtrace_id).toBeUndefined();
    expect(error.errorType).toBeUndefined();
    expect(error.error_data).toBeUndefined();
  });
});
