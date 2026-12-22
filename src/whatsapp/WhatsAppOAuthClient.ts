import type { JsonValue } from './Json.js';
import { isJsonObject } from './Json.js';
import { WhatsAppApiError, WhatsAppValidationError } from './WhatsAppErrors.js';
import type {
  ExchangeOAuthCodeParams,
  ExchangeOAuthCodeResult,
  WhatsAppOAuthClientOptions,
} from './WhatsAppOAuthTypes.js';
import { defaultRequestFn, readJsonSafely, type WhatsAppRequestFn } from './WhatsAppRequest.js';
import { buildGraphUrl, isNonEmptyString, requireApiVersion } from './whatsAppUtils.js';

export type * from './WhatsAppOAuthTypes.js';

const REDACTED = '[redacted]';

function redactJson(value: JsonValue | undefined, secrets: string[]): JsonValue | undefined {
  if (value === undefined) return undefined;
  let text = JSON.stringify(value);
  for (const secret of secrets) {
    // JSON-escaped form too, so a value with quotes or backslashes cannot slip through.
    for (const variant of new Set([secret, JSON.stringify(secret).slice(1, -1)])) {
      text = text.split(variant).join(REDACTED);
    }
  }
  return JSON.parse(text) as JsonValue;
}

function requireField(value: JsonValue | undefined, name: string): string {
  if (!isNonEmptyString(value)) throw new WhatsAppValidationError(`WhatsApp ${name} is required`);
  return value;
}

/**
 * Client of the Graph `oauth/access_token` endpoint. Unlike the other clients it has no access token: it
 * produces one. The request is a GET with `client_secret` and `code` in the query string, so every error
 * raised here is built without the URL and with the secret, code and redirect URI scrubbed from Meta's body.
 */
export class WhatsAppOAuthClient {
  private readonly apiVersion: string;
  private readonly baseUrl: string;
  private readonly requestFn: WhatsAppRequestFn;

  constructor(options: WhatsAppOAuthClientOptions) {
    this.apiVersion = requireApiVersion(options?.apiVersion);
    this.baseUrl = isNonEmptyString(options.baseUrl) ? options.baseUrl : 'https://graph.facebook.com';
    this.requestFn = options.requestFn ?? defaultRequestFn;
  }

  /**
   * Exchanges the Embedded Signup `code` for an access token (`GET /oauth/access_token`).
   *
   * @param params - App id, app secret, code and redirect URI
   * @returns The access token with its type and lifetime, when Meta sends them
   * @throws {WhatsAppValidationError} When any parameter is blank
   * @throws {WhatsAppApiError} When Meta answers non-2xx (`statusCode`, `graphMessage` and a scrubbed `raw`), answers
   * 2xx without an `access_token`, or the transport fails (no `statusCode`, no `cause`). The URL is never included
   * @example
   * ```typescript
   * const { accessToken } = await new WhatsAppOAuthClient({ apiVersion: 'v27.0' }).exchangeOAuthCode({
   *   clientId, clientSecret, code, redirectUri,
   * });
   * ```
   */
  async exchangeOAuthCode(params: ExchangeOAuthCodeParams): Promise<ExchangeOAuthCodeResult> {
    const clientId = requireField(params?.clientId, 'clientId');
    const clientSecret = requireField(params.clientSecret, 'clientSecret');
    const code = requireField(params.code, 'code');
    const redirectUri = requireField(params.redirectUri, 'redirectUri');
    const secrets = [clientSecret, code, redirectUri];

    const url = buildGraphUrl(this.baseUrl, this.apiVersion, 'oauth/access_token', {
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: redirectUri,
    });

    let response;
    try {
      response = await this.requestFn(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
    } catch {
      // The transport error may quote the URL; neither its message nor itself is kept.
      throw new WhatsAppApiError('WhatsApp OAuth code exchange failed: transport error');
    }

    const body = await readJsonSafely(response.body);
    const statusCode = response.statusCode;
    if (statusCode < 200 || statusCode >= 300) {
      throw new WhatsAppApiError('WhatsApp OAuth code exchange failed', {
        statusCode,
        raw: redactJson(body, secrets),
      });
    }

    const accessToken = isJsonObject(body) ? body['access_token'] : undefined;
    if (!isNonEmptyString(accessToken)) {
      throw new WhatsAppApiError('WhatsApp OAuth code exchange returned no access_token', { statusCode });
    }

    const tokenType = isJsonObject(body) ? body['token_type'] : undefined;
    const expiresIn = isJsonObject(body) ? Number(body['expires_in']) : Number.NaN;

    return {
      accessToken: accessToken.trim(),
      tokenType: typeof tokenType === 'string' ? tokenType : undefined,
      expiresIn: Number.isFinite(expiresIn) ? expiresIn : undefined,
    };
  }
}
