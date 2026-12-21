import type { JsonValue } from './Json.js';
import { isJsonObject } from './Json.js';
import type { WhatsAppRequestFn, WhatsAppRequestInit } from './WhatsAppRequest.js';
import { readJsonSafely } from './WhatsAppRequest.js';

export type WhatsAppRetryConfig = {
  maxAttempts: number;
  baseDelayMs: number;
  maxDelayMs: number;
  jitterRatio: number;
};

const DEFAULT_RETRY_CONFIG: WhatsAppRetryConfig = {
  maxAttempts: 3,
  baseDelayMs: 250,
  maxDelayMs: 5_000,
  jitterRatio: 0.1,
};

function parseWhatsAppErrorCode(body: JsonValue | undefined): number | undefined {
  if (!isJsonObject(body)) return undefined;
  const error = body['error'];
  if (!isJsonObject(error)) return undefined;

  const code = error['code'];
  return typeof code === 'number' && Number.isFinite(code) ? code : undefined;
}

/**
 * Checks whether an API error should be retried.
 *
 * @param status - HTTP status code
 * @param body - Parsed JSON response body (optional)
 * @returns True when the error is considered retryable
 */
export function isWhatsAppRetryableError(
  status: number,
  body: JsonValue | undefined,
): boolean {
  if (status === 429) return true;
  if (status >= 500 && status <= 599) return true;

  const errorCode = parseWhatsAppErrorCode(body);
  // WhatsApp Cloud API throttling
  if (errorCode === 131056) return true;

  return false;
}

/**
 * Calculates exponential backoff delay (with jitter).
 *
 * @param attempt - Current attempt number (1-based)
 * @param overrides - Optional retry configuration overrides
 * @returns Backoff delay in milliseconds
 */
export function calculateBackoffMs(
  attempt: number,
  overrides: Partial<WhatsAppRetryConfig> = {},
): number {
  const config: WhatsAppRetryConfig = { ...DEFAULT_RETRY_CONFIG, ...overrides };

  const exponent = Math.max(0, attempt - 1);
  const base = config.baseDelayMs * Math.pow(2, exponent);
  const capped = Math.min(base, config.maxDelayMs);

  const jitter = capped * config.jitterRatio * Math.random();
  return Math.round(Math.min(capped + jitter, config.maxDelayMs));
}

/**
 * Sleeps for the requested amount of time.
 *
 * @param delayMs - Delay in milliseconds
 * @returns Promise that resolves after the delay
 */
export async function sleep(delayMs: number): Promise<void> {
  await new Promise<void>((resolve) => {
    globalThis.setTimeout(resolve, delayMs);
  });
}

/**
 * Builds a retry configuration from defaults and overrides.
 *
 * @param overrides - Optional retry configuration overrides
 * @returns Merged retry configuration
 */
export function getWhatsAppRetryConfig(
  overrides: Partial<WhatsAppRetryConfig> = {},
): WhatsAppRetryConfig {
  return { ...DEFAULT_RETRY_CONFIG, ...overrides };
}

const TRANSIENT_NETWORK_CODES = new Set([
  'ECONNRESET',
  'ECONNREFUSED',
  'ETIMEDOUT',
  'EAI_AGAIN',
  'EPIPE',
  'ENOTFOUND',
]);

function isTransientNetworkError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const code = (error as { code?: unknown }).code;
  if (typeof code !== 'string') return false;
  return TRANSIENT_NETWORK_CODES.has(code) || code.startsWith('UND_ERR_');
}

export type PostWithRetryOptions = {
  /** Retry configuration overrides (attempts and backoff). */
  retry?: Partial<WhatsAppRetryConfig>;
  /** Replaces the default `sleep` (useful for tests). */
  sleepFn?: (delayMs: number) => Promise<void>;
};

export type PostWithRetryResult = {
  statusCode: number;
  body: JsonValue | undefined;
  /** Number of requests made (1 = no retry). */
  attempts: number;
};

/**
 * Sends a request retrying only throttling (HTTP 429 / code 131056), 5xx and transient network errors,
 * with exponential backoff. Client errors (4xx) are returned on the first attempt.
 *
 * The final response is returned even when it is still retryable, so the caller decides how to map it to
 * an error. A transient network error on the last attempt is rethrown. Non-transient errors are never retried.
 * Retrying a non-idempotent POST can duplicate a message when the server processed the first attempt, so use it
 * only where the caller accepts that risk.
 *
 * @param requestFn - HTTP function used to perform the request
 * @param url - Full request URL
 * @param init - Request init (method, headers, body)
 * @param options - Retry and sleep overrides (optional)
 * @returns Final status code, parsed body and attempts made
 * @throws The underlying error when it is not transient or attempts are exhausted
 */
export async function postWithRetry(
  requestFn: WhatsAppRequestFn,
  url: string,
  init: WhatsAppRequestInit,
  options: PostWithRetryOptions = {},
): Promise<PostWithRetryResult> {
  const config = getWhatsAppRetryConfig(options.retry);
  const sleepFn = options.sleepFn ?? sleep;

  for (let attempt = 1; ; attempt += 1) {
    const isLast = attempt >= config.maxAttempts;

    let statusCode: number;
    let body: JsonValue | undefined;
    try {
      const response = await requestFn(url, init);
      statusCode = response.statusCode;
      body = await readJsonSafely(response.body);
    } catch (error) {
      if (isLast || !isTransientNetworkError(error)) throw error;
      await sleepFn(calculateBackoffMs(attempt, config));
      continue;
    }

    const ok = statusCode >= 200 && statusCode < 300;
    if (ok || isLast || !isWhatsAppRetryableError(statusCode, body)) {
      return { statusCode, body, attempts: attempt };
    }
    await sleepFn(calculateBackoffMs(attempt, config));
  }
}
