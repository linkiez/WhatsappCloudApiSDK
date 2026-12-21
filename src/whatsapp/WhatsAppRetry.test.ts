import { calculateBackoffMs, isWhatsAppRetryableError, postWithRetry } from './WhatsAppRetry';

import type { JsonValue } from './Json';
import type { WhatsAppRequestFn, WhatsAppResponse } from './WhatsAppRequest';

function mockResponse(statusCode: number, json: JsonValue): WhatsAppResponse {
  return {
    statusCode,
    body: {
      json: async () => json,
      text: async () => JSON.stringify(json),
      arrayBuffer: async () => new ArrayBuffer(0),
    },
  };
}

describe('WhatsAppRetry', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  describe('isWhatsAppRetryableError', () => {
    it('should return true for HTTP 429', () => {
      expect(isWhatsAppRetryableError(429, undefined)).toBe(true);
    });

    it('should return true for WhatsApp throttling error code 131056', () => {
      expect(
        isWhatsAppRetryableError(400, {
          error: {
            code: 131056,
            message: 'Throttled',
          },
        }),
      ).toBe(true);
    });

    it('should return false for non-retryable errors', () => {
      expect(
        isWhatsAppRetryableError(400, {
          error: { code: 100, message: 'Bad request' },
        }),
      ).toBe(false);
    });
  });

  describe('calculateBackoffMs', () => {
    it('should calculate exponential backoff with jitter', () => {
      jest.spyOn(Math, 'random').mockReturnValue(0);

      expect(calculateBackoffMs(1, { baseDelayMs: 250 })).toBe(250);
      expect(calculateBackoffMs(2, { baseDelayMs: 250 })).toBe(500);
      expect(calculateBackoffMs(3, { baseDelayMs: 250 })).toBe(1000);
    });

    it('should cap backoff at maxDelayMs', () => {
      jest.spyOn(Math, 'random').mockReturnValue(0);

      expect(
        calculateBackoffMs(10, { baseDelayMs: 250, maxDelayMs: 1000 }),
      ).toBe(1000);
    });
  });

  describe('postWithRetry', () => {
    const init = { method: 'POST', body: '{}' };
    const retry = { maxAttempts: 3, baseDelayMs: 10, maxDelayMs: 100, jitterRatio: 0 };

    it('returns the first successful response without retrying', async () => {
      const requestFn = jest.fn<ReturnType<WhatsAppRequestFn>, Parameters<WhatsAppRequestFn>>()
        .mockResolvedValue(mockResponse(200, { ok: true }));
      const sleepFn = jest.fn().mockResolvedValue(undefined);

      const result = await postWithRetry(requestFn, 'https://x/y', init, { retry, sleepFn });

      expect(result).toEqual({ statusCode: 200, body: { ok: true }, attempts: 1 });
      expect(requestFn).toHaveBeenCalledTimes(1);
      expect(sleepFn).not.toHaveBeenCalled();
    });

    it('retries 429 and 5xx with the configured backoff until success', async () => {
      const requestFn = jest.fn<ReturnType<WhatsAppRequestFn>, Parameters<WhatsAppRequestFn>>()
        .mockResolvedValueOnce(mockResponse(429, { error: { code: 4 } }))
        .mockResolvedValueOnce(mockResponse(503, {}))
        .mockResolvedValueOnce(mockResponse(200, { ok: true }));
      const sleepFn = jest.fn().mockResolvedValue(undefined);

      const result = await postWithRetry(requestFn, 'https://x/y', init, { retry, sleepFn });

      expect(result.attempts).toBe(3);
      expect(result.statusCode).toBe(200);
      expect(sleepFn.mock.calls.map((c) => c[0])).toEqual([10, 20]);
    });

    it('returns the last retryable response when attempts are exhausted', async () => {
      const requestFn = jest.fn<ReturnType<WhatsAppRequestFn>, Parameters<WhatsAppRequestFn>>()
        .mockResolvedValue(mockResponse(500, { error: { code: 1 } }));
      const sleepFn = jest.fn().mockResolvedValue(undefined);

      const result = await postWithRetry(requestFn, 'https://x/y', init, { retry, sleepFn });

      expect(result.statusCode).toBe(500);
      expect(result.attempts).toBe(3);
      expect(requestFn).toHaveBeenCalledTimes(3);
    });

    it('does not retry client errors', async () => {
      const requestFn = jest.fn<ReturnType<WhatsAppRequestFn>, Parameters<WhatsAppRequestFn>>()
        .mockResolvedValue(mockResponse(400, { error: { code: 100 } }));
      const sleepFn = jest.fn().mockResolvedValue(undefined);

      const result = await postWithRetry(requestFn, 'https://x/y', init, { retry, sleepFn });

      expect(result).toEqual({ statusCode: 400, body: { error: { code: 100 } }, attempts: 1 });
      expect(sleepFn).not.toHaveBeenCalled();
    });

    it('retries transient network errors and rethrows non-transient ones', async () => {
      const transient = Object.assign(new Error('reset'), { code: 'ECONNRESET' });
      const requestFn = jest.fn<ReturnType<WhatsAppRequestFn>, Parameters<WhatsAppRequestFn>>()
        .mockRejectedValueOnce(transient)
        .mockResolvedValueOnce(mockResponse(200, {}));
      const sleepFn = jest.fn().mockResolvedValue(undefined);

      await expect(
        postWithRetry(requestFn, 'https://x/y', init, { retry, sleepFn }),
      ).resolves.toMatchObject({ statusCode: 200, attempts: 2 });

      const fatal = new Error('boom');
      const failing = jest.fn<ReturnType<WhatsAppRequestFn>, Parameters<WhatsAppRequestFn>>()
        .mockRejectedValue(fatal);
      await expect(
        postWithRetry(failing, 'https://x/y', init, { retry, sleepFn }),
      ).rejects.toBe(fatal);
      expect(failing).toHaveBeenCalledTimes(1);
    });

    it('rethrows a transient error after the last attempt', async () => {
      const transient = Object.assign(new Error('timeout'), { code: 'UND_ERR_CONNECT_TIMEOUT' });
      const requestFn = jest.fn<ReturnType<WhatsAppRequestFn>, Parameters<WhatsAppRequestFn>>()
        .mockRejectedValue(transient);
      const sleepFn = jest.fn().mockResolvedValue(undefined);

      await expect(
        postWithRetry(requestFn, 'https://x/y', init, { retry, sleepFn }),
      ).rejects.toBe(transient);
      expect(requestFn).toHaveBeenCalledTimes(3);
    });
  });
});
