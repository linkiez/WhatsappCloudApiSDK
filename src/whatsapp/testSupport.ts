import type { JsonValue } from './Json.js';
import type { WhatsAppRequestFn, WhatsAppRequestInit } from './WhatsAppRequest.js';

/** One request captured by {@link createMockTransport}. */
export type CapturedCall = { url: string; init: WhatsAppRequestInit };

/**
 * Builds a mock transport for client tests: answers each call with the next queued reply and records the calls.
 *
 * @param replies - Replies in call order; the last one repeats. A reply is `[statusCode, body]` or just a body (200)
 * @returns The transport function and the list of captured calls
 */
export function createMockTransport(...replies: Array<JsonValue | [number, JsonValue]>): {
  requestFn: WhatsAppRequestFn;
  calls: CapturedCall[];
} {
  const calls: CapturedCall[] = [];
  const requestFn: WhatsAppRequestFn = async (url, init) => {
    calls.push({ url, init });
    const reply = replies[Math.min(calls.length - 1, replies.length - 1)] ?? {};
    const [statusCode, body] =
      Array.isArray(reply) && reply.length === 2 && typeof reply[0] === 'number'
        ? (reply as [number, JsonValue])
        : [200, reply as JsonValue];
    return {
      statusCode,
      body: {
        json: async () => body,
        text: async () => JSON.stringify(body),
        arrayBuffer: async () => new ArrayBuffer(0),
      },
    };
  };
  return { requestFn, calls };
}

/**
 * Parses the JSON body of a captured call.
 *
 * @param call - Captured call
 * @returns The parsed body
 */
export function jsonBodyOf(call: CapturedCall | undefined): Record<string, unknown> {
  return JSON.parse(String(call?.init.body)) as Record<string, unknown>;
}
