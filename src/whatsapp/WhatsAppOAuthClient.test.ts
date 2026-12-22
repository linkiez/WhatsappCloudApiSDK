import { WhatsAppApiError, WhatsAppValidationError } from './WhatsAppErrors';
import { WhatsAppOAuthClient } from './WhatsAppOAuthClient';
import { createMockTransport } from './testSupport';
import type { WhatsAppRequestFn } from './WhatsAppRequest';

const params = {
  clientId: '123',
  clientSecret: 'S3CRET-VALUE',
  code: 'ONE-TIME-CODE',
  redirectUri: 'https://example.com/cb',
};

function everythingOf(error: unknown): string {
  const e = error as WhatsAppApiError;
  return [
    String(error),
    e.message,
    e.stack ?? '',
    JSON.stringify(e),
    JSON.stringify(e.raw ?? null),
    JSON.stringify(e.responseBody ?? null),
    String(e.graphMessage ?? ''),
    String((e as { cause?: unknown }).cause ?? ''),
  ].join('\n');
}

async function failureOf(client: WhatsAppOAuthClient): Promise<unknown> {
  try {
    await client.exchangeOAuthCode(params);
  } catch (error) {
    return error;
  }
  throw new Error('expected the exchange to fail');
}

describe('WhatsAppOAuthClient', () => {
  it('requires apiVersion', () => {
    expect(() => new WhatsAppOAuthClient({} as never)).toThrow(WhatsAppValidationError);
  });

  it('exchanges the code with a GET and the four query parameters on the given version', async () => {
    const { requestFn, calls } = createMockTransport({
      access_token: ' tok ',
      token_type: 'bearer',
      expires_in: 3600,
    });

    const result = await new WhatsAppOAuthClient({ apiVersion: 'v27.0', requestFn }).exchangeOAuthCode(params);

    expect(result).toEqual({ accessToken: 'tok', tokenType: 'bearer', expiresIn: 3600 });
    const url = new URL(calls[0]?.url ?? '');
    expect(url.origin + url.pathname).toBe('https://graph.facebook.com/v27.0/oauth/access_token');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: '123',
      client_secret: 'S3CRET-VALUE',
      code: 'ONE-TIME-CODE',
      redirect_uri: 'https://example.com/cb',
    });
    expect(calls[0]?.init.method).toBe('GET');
    expect(calls[0]?.init.headers).toEqual({ Accept: 'application/json' });
  });

  it('accepts expires_in as a numeric string and omits missing metadata', async () => {
    const { requestFn } = createMockTransport({ access_token: 'tok', expires_in: '60' });
    const client = new WhatsAppOAuthClient({ apiVersion: 'v27.0', requestFn });
    await expect(client.exchangeOAuthCode(params)).resolves.toEqual({
      accessToken: 'tok',
      tokenType: undefined,
      expiresIn: 60,
    });

    const bare = createMockTransport({ access_token: 'tok' });
    const bareResult = await new WhatsAppOAuthClient({ apiVersion: 'v27.0', requestFn: bare.requestFn }).exchangeOAuthCode(params);
    expect(bareResult.expiresIn).toBeUndefined();
  });

  it.each(['clientId', 'clientSecret', 'code', 'redirectUri'] as const)('rejects a blank %s without calling Meta', async (field) => {
    const { requestFn, calls } = createMockTransport({});
    const client = new WhatsAppOAuthClient({ apiVersion: 'v27.0', requestFn });

    await expect(client.exchangeOAuthCode({ ...params, [field]: '  ' })).rejects.toThrow(WhatsAppValidationError);
    expect(calls).toHaveLength(0);
  });

  describe('secrets never leak through errors', () => {
    it('keeps the graph error but scrubs secret, code and redirect URI echoed by Meta', async () => {
      const { requestFn } = createMockTransport([
        400,
        {
          error: {
            message: 'Invalid code ONE-TIME-CODE',
            type: 'OAuthException',
            code: 100,
            fbtrace_id: 'trace',
            error_data: { hint: 'secret S3CRET-VALUE at https://example.com/cb' },
          },
        },
      ]);

      const error = await failureOf(new WhatsAppOAuthClient({ apiVersion: 'v27.0', requestFn }));

      expect(error).toBeInstanceOf(WhatsAppApiError);
      const apiError = error as WhatsAppApiError;
      expect(apiError.statusCode).toBe(400);
      expect(apiError.errorCode).toBe(100);
      expect(apiError.errorType).toBe('OAuthException');
      expect(apiError.fbtrace_id).toBe('trace');
      expect(apiError.graphMessage).toBe('Invalid code [redacted]');
      const dump = everythingOf(error);
      for (const secret of [params.clientSecret, params.code, params.redirectUri, 'oauth/access_token', 'client_secret']) {
        expect(dump).not.toContain(secret);
      }
    });

    it('scrubs values that need JSON escaping', async () => {
      const tricky = { ...params, clientSecret: 'a"b\\c' };
      const { requestFn } = createMockTransport([400, { error: { message: 'bad a"b\\c' } }]);

      const error = await new WhatsAppOAuthClient({ apiVersion: 'v27.0', requestFn })
        .exchangeOAuthCode(tricky)
        .catch((e: unknown) => e);

      expect(everythingOf(error)).not.toContain('a"b');
      expect(everythingOf(error)).not.toContain('a\\"b');
    });

    it('drops a transport error whose message quotes the URL, and its cause', async () => {
      const requestFn: WhatsAppRequestFn = async (url) => {
        throw new Error(`connect ETIMEDOUT ${url}`, { cause: new Error(`inner ${url}`) });
      };

      const error = await failureOf(new WhatsAppOAuthClient({ apiVersion: 'v27.0', requestFn }));

      expect(error).toBeInstanceOf(WhatsAppApiError);
      expect((error as WhatsAppApiError).statusCode).toBeUndefined();
      expect((error as { cause?: unknown }).cause).toBeUndefined();
      const dump = everythingOf(error);
      for (const secret of [params.clientSecret, params.code, 'client_secret', 'graph.facebook.com']) {
        expect(dump).not.toContain(secret);
      }
    });

    it('does not echo the answer when a 2xx has no access_token', async () => {
      const { requestFn } = createMockTransport({ note: 'S3CRET-VALUE ONE-TIME-CODE' });

      const error = await failureOf(new WhatsAppOAuthClient({ apiVersion: 'v27.0', requestFn }));

      expect((error as WhatsAppApiError).statusCode).toBe(200);
      expect((error as WhatsAppApiError).raw).toBeUndefined();
      const dump = everythingOf(error);
      expect(dump).not.toContain(params.clientSecret);
      expect(dump).not.toContain(params.code);
    });

    it('survives an unparsable error body', async () => {
      const requestFn: WhatsAppRequestFn = async () => ({
        statusCode: 502,
        body: {
          json: async () => {
            throw new SyntaxError('Unexpected token S3CRET-VALUE');
          },
          text: async () => '',
          arrayBuffer: async () => new ArrayBuffer(0),
        },
      });

      const error = await failureOf(new WhatsAppOAuthClient({ apiVersion: 'v27.0', requestFn }));

      expect((error as WhatsAppApiError).statusCode).toBe(502);
      expect(everythingOf(error)).not.toContain(params.clientSecret);
    });
  });
});
