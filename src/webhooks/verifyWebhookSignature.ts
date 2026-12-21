import { createHmac, timingSafeEqual } from 'node:crypto';

import { WhatsAppValidationError } from '../whatsapp/WhatsAppErrors.js';

const SIGNATURE_PREFIX = 'sha256=';
const SHA256_HEX_LENGTH = 64;

export type VerifyWebhookSignatureParams = {
  /** Body exactly as received (string or bytes); never a re-serialised object. */
  rawBody: string | Uint8Array;
  /** Value of the `X-Hub-Signature-256` header. */
  signatureHeader: string | undefined;
  /** Meta app secret. */
  appSecret: string;
};

/**
 * Verifies the `X-Hub-Signature-256` header of a Meta webhook (HMAC SHA-256 of the raw body, timing-safe compare).
 *
 * A missing, malformed or mismatching signature returns `false`; it never throws for bad input from the network.
 *
 * @param params - Raw body, signature header and app secret
 * @returns True only when the signature matches the raw body
 * @throws {WhatsAppValidationError} When the app secret is blank (a configuration error, not a bad request)
 * @example
 * ```typescript
 * const ok = verifyWebhookSignature({
 *   rawBody: req.rawBody,
 *   signatureHeader: req.header('x-hub-signature-256'),
 *   appSecret: process.env.WHATSAPP_APP_SECRET ?? '',
 * });
 * ```
 */
export function verifyWebhookSignature(params: VerifyWebhookSignatureParams): boolean {
  if (typeof params.appSecret !== 'string' || params.appSecret.trim().length === 0) {
    throw new WhatsAppValidationError('WhatsApp appSecret is required');
  }

  const header = params.signatureHeader;
  if (typeof header !== 'string' || !header.startsWith(SIGNATURE_PREFIX)) return false;

  const received = header.slice(SIGNATURE_PREFIX.length);
  if (received.length !== SHA256_HEX_LENGTH || !/^[0-9a-fA-F]+$/.test(received)) return false;

  const expected = createHmac('sha256', params.appSecret).update(params.rawBody).digest();
  return timingSafeEqual(expected, Buffer.from(received, 'hex'));
}
