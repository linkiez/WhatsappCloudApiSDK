import type { JsonObject, JsonValue } from './Json.js';
import { isJsonObject } from './Json.js';

export class WhatsAppValidationError extends Error {
  override name = 'WhatsAppValidationError';
}

type GraphApiErrorFields = {
  errorCode?: string | number;
  errorSubcode?: string | number;
  errorType?: string;
  graphMessage?: string;
  fbtrace_id?: string;
  error_data?: JsonObject;
};

function asCode(value: JsonValue | undefined): string | number | undefined {
  return typeof value === 'number' || typeof value === 'string' ? value : undefined;
}

function asString(value: JsonValue | undefined): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function extractGraphApiErrorFields(raw: JsonValue | undefined): GraphApiErrorFields {
  if (!isJsonObject(raw)) return {};

  const errorValue = raw['error'];
  if (!isJsonObject(errorValue)) return {};

  const errorData = errorValue['error_data'];

  return {
    errorCode: asCode(errorValue['code']),
    errorSubcode: asCode(errorValue['error_subcode']),
    errorType: asString(errorValue['type']),
    graphMessage: asString(errorValue['message']),
    fbtrace_id: asString(errorValue['fbtrace_id']),
    error_data: isJsonObject(errorData) ? errorData : undefined,
  };
}

/**
 * Error raised when the Graph API answers with a non-2xx status or an unusable body.
 *
 * `message` is the SDK description; the Graph payload is exposed through typed fields so callers can log and
 * branch on them without touching `raw`. `fbtrace_id` is the identifier to quote when opening a Meta support case.
 */
export class WhatsAppApiError extends Error {
  override name = 'WhatsAppApiError';
  /** HTTP status of the response. */
  public readonly statusCode?: number;
  public readonly responseBody?: JsonValue;
  /** Graph `error.code`. */
  public readonly errorCode?: string | number;
  /** Graph `error.error_subcode`. */
  public readonly errorSubcode?: string | number;
  /** Graph `error.type` (for example `OAuthException`). */
  public readonly errorType?: string;
  /** Graph `error.message` (the SDK `message` stays generic). */
  public readonly graphMessage?: string;
  /** Graph `error.fbtrace_id`. */
  public readonly fbtrace_id?: string;
  /** Graph `error.error_data` (for example `details`). */
  public readonly error_data?: JsonObject;
  public readonly raw?: JsonValue;

  constructor(
    message: string,
    options?: {
      statusCode?: number;
      responseBody?: JsonValue;
      raw?: JsonValue;
      errorCode?: string | number;
      errorSubcode?: string | number;
      cause?: Error;
    },
  ) {
    super(message, options?.cause ? { cause: options.cause } : undefined);
    this.statusCode = options?.statusCode;

    this.raw = options?.raw ?? options?.responseBody;
    this.responseBody = options?.responseBody ?? options?.raw;

    const extracted = extractGraphApiErrorFields(this.raw);
    this.errorCode = options?.errorCode ?? extracted.errorCode;
    this.errorSubcode = options?.errorSubcode ?? extracted.errorSubcode;
    this.errorType = extracted.errorType;
    this.graphMessage = extracted.graphMessage;
    this.fbtrace_id = extracted.fbtrace_id;
    this.error_data = extracted.error_data;
  }
}
