import type { JsonValue } from './Json.js';
import { WhatsAppApiError, WhatsAppValidationError } from './WhatsAppErrors.js';
import type { WhatsAppManagementClientOptions } from './WhatsAppManagementTypes.js';
import { defaultRequestFn, readJsonSafely, type WhatsAppRequestFn } from './WhatsAppRequest.js';
import { isNonEmptyString, requireApiVersion } from './whatsAppUtils.js';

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

  protected async requestJson(
    url: string,
    init: { method: string; body?: JsonValue },
  ): Promise<JsonValue | undefined> {
    const body = init.body === undefined ? undefined : JSON.stringify(init.body);

    const response = await this.requestFn(url, {
      method: init.method,
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
      body,
    });
  
    const responseBody = await readJsonSafely(response.body);
  
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw new WhatsAppApiError('WhatsApp Graph API request failed', {
        statusCode: response.statusCode,
        raw: responseBody,
      });
    }
  
    return responseBody;
  }
}
