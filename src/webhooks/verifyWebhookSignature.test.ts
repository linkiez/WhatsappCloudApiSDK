import { createHmac } from 'node:crypto';

import { WhatsAppValidationError } from '../whatsapp/WhatsAppErrors';
import { verifyWebhookSignature } from './verifyWebhookSignature';

const SECRET = 'app-secret-for-tests';
const BODY = '{"object":"whatsapp_business_account","entry":[]}';

function sign(body: string | Uint8Array, secret = SECRET): string {
  return `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;
}

describe('verifyWebhookSignature', () => {
  it('accepts a valid signature over the raw string body', () => {
    expect(
      verifyWebhookSignature({ rawBody: BODY, signatureHeader: sign(BODY), appSecret: SECRET }),
    ).toBe(true);
  });

  it('accepts a valid signature over raw bytes', () => {
    const bytes = new TextEncoder().encode(BODY);
    expect(
      verifyWebhookSignature({ rawBody: bytes, signatureHeader: sign(bytes), appSecret: SECRET }),
    ).toBe(true);
  });

  it('rejects a body altered after signing (re-serialised JSON is not the raw body)', () => {
    const header = sign(BODY);
    const reserialised = JSON.stringify(JSON.parse(BODY), null, 2);

    expect(
      verifyWebhookSignature({ rawBody: reserialised, signatureHeader: header, appSecret: SECRET }),
    ).toBe(false);
  });

  it('rejects a signature made with another secret', () => {
    expect(
      verifyWebhookSignature({
        rawBody: BODY,
        signatureHeader: sign(BODY, 'other'),
        appSecret: SECRET,
      }),
    ).toBe(false);
  });

  it.each([undefined, '', 'sha256=', 'sha1=abcd', 'abcd', 'sha256=zz', `${sign(BODY)}00`])(
    'rejects a missing or malformed header (%s)',
    (header) => {
      expect(
        verifyWebhookSignature({ rawBody: BODY, signatureHeader: header, appSecret: SECRET }),
      ).toBe(false);
    },
  );

  it('rejects a truncated signature without throwing on length mismatch', () => {
    expect(
      verifyWebhookSignature({
        rawBody: BODY,
        signatureHeader: sign(BODY).slice(0, 20),
        appSecret: SECRET,
      }),
    ).toBe(false);
  });

  it('requires the app secret', () => {
    expect(() =>
      verifyWebhookSignature({ rawBody: BODY, signatureHeader: sign(BODY), appSecret: ' ' }),
    ).toThrow(WhatsAppValidationError);
  });
});
