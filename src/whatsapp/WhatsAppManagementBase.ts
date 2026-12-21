import type { FormData as UndiciFormData } from 'undici';

import type { JsonValue } from './Json.js';
import { WhatsAppApiError, WhatsAppValidationError } from './WhatsAppErrors.js';
import type { WhatsAppManagementClientOptions } from './WhatsAppManagementTypes.js';
import { defaultRequestFn, readJsonSafely, type WhatsAppRequestFn } from './WhatsAppRequest.js';
import { buildGraphUrl, isNonEmptyString, requireApiVersion } from './whatsAppUtils.js';

/** Raw outcome of a Graph request: HTTP status plus the JSON body (when it parses). */
export type WhatsAppRawResult = {
  statusCode: number;
  body: JsonValue | undefined;
};

/**
 * Shared transport of the management clients: credentials, Graph base URL and JSON requests with error mapping.
 */
export class WhatsAppManagementBase {
  protected readonly accessToken: string;
  protected readonly apiVersion: string;
  protected readonly baseUrl: string;
  protected readonly requestFn: WhatsAppRequestFn;

  constructor(options: WhatsAppManagementClientOptions) {
    if (!isNonEmptyString(options?.accessToken)) {
      throw new WhatsAppValidationError('WhatsApp accessToken is required');
    }

    this.accessToken = options.accessToken;
    this.apiVersion = requireApiVersion(options.apiVersion);
    this.baseUrl = isNonEmptyString(options.baseUrl)
      ? options.baseUrl
      : 'https://graph.facebook.com';
    this.requestFn = options.requestFn ?? defaultRequestFn;
  }

  /**
   * Builds a Graph URL for `path` using the configured base URL and API version.
   *
   * @param path - Path after the version, for example `<WABA_ID>/flows`
   * @param query - Query parameters; blank values are skipped
   * @returns The absolute URL
   */
  protected graphUrl(path: string, query?: Record<string, string | undefined>): string {
    return buildGraphUrl(this.baseUrl, this.apiVersion, path, query);
  }

  /**
   * Sends a JSON request and returns the status and body without mapping non-2xx to an error.
   * Use it when the error body carries data the caller needs (for example partial failures).
   *
   * @param url - Absolute Graph URL
   * @param init - Method and optional JSON body
   * @returns Status code and parsed body
   */
  protected async requestRaw(
    url: string,
    init: { method: string; body?: JsonValue },
  ): Promise<WhatsAppRawResult> {
    const response = await this.requestFn(url, {
      method: init.method,
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });

    return { statusCode: response.statusCode, body: await readJsonSafely(response.body) };
  }

  /**
   * Sends a JSON request and maps non-2xx answers to {@link WhatsAppApiError}.
   *
   * @param url - Absolute Graph URL
   * @param init - Method and optional JSON body
   * @returns The parsed response body
   * @throws {WhatsAppApiError} When the Graph API answers with a non-2xx status
   */
  protected async requestJson(
    url: string,
    init: { method: string; body?: JsonValue },
  ): Promise<JsonValue | undefined> {
    const result = await this.requestRaw(url, init);
    return this.ensureSuccess(result);
  }

  /**
   * Sends a multipart form (the `Content-Type` boundary is set by the transport).
   *
   * @param url - Absolute Graph URL
   * @param form - Form to send
   * @returns The parsed response body
   * @throws {WhatsAppApiError} When the Graph API answers with a non-2xx status
   */
  protected async requestForm(url: string, form: UndiciFormData): Promise<JsonValue | undefined> {
    const response = await this.requestFn(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.accessToken}` },
      body: form,
    });

    return this.ensureSuccess({
      statusCode: response.statusCode,
      body: await readJsonSafely(response.body),
    });
  }

  /**
   * Returns the body of a 2xx result and throws {@link WhatsAppApiError} otherwise.
   *
   * @param result - Raw result of a request
   * @returns The parsed body
   * @throws {WhatsAppApiError} When the status is not 2xx
   */
  protected ensureSuccess(result: WhatsAppRawResult): JsonValue | undefined {
    if (result.statusCode < 200 || result.statusCode >= 300) {
      throw new WhatsAppApiError('WhatsApp Graph API request failed', {
        statusCode: result.statusCode,
        raw: result.body,
      });
    }
    return result.body;
  }
}
