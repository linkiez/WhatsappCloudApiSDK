import { WhatsAppApiError, WhatsAppValidationError } from './WhatsAppErrors';
import WhatsAppMediaClient from './WhatsAppMediaService';
import { createMockTransport } from './testSupport';

function build(...replies: Parameters<typeof createMockTransport>) {
  const transport = createMockTransport(...replies);
  const client = new WhatsAppMediaClient({
    accessToken: 'tok',
    phoneNumberId: '555',
    apiVersion: 'v27.0',
    requestFn: transport.requestFn,
  });
  return { client, calls: transport.calls };
}

describe('WhatsAppMediaClient.uploadResumable', () => {
  const params = {
    appId: 'APP1',
    fileName: 'exemplo.pdf',
    contentType: 'application/pdf',
    content: new Uint8Array([1, 2, 3, 4]),
  };

  it('should open a session and send the bytes, returning the header handle', async () => {
    const { client, calls } = build({ id: 'upload:SES1' }, { h: '4::aW1hZ2U=' });

    const result = await client.uploadResumable(params);

    expect(result).toEqual({ handle: '4::aW1hZ2U=' });
    expect(calls[0]?.url).toBe(
      'https://graph.facebook.com/v27.0/APP1/uploads?file_name=exemplo.pdf&file_length=4&file_type=application%2Fpdf',
    );
    expect(calls[0]?.init.method).toBe('POST');
    expect(calls[0]?.init.headers).toEqual({ Authorization: 'OAuth tok' });
    expect(calls[1]?.url).toBe('https://graph.facebook.com/v27.0/upload:SES1');
    expect(calls[1]?.init.headers).toEqual({ Authorization: 'OAuth tok', file_offset: '0' });
    expect(calls[1]?.init.body).toBe(params.content);
  });

  it('should fail when Meta refuses the session', async () => {
    const { client } = build([400, { error: { message: 'bad app' } }]);

    await expect(client.uploadResumable(params)).rejects.toBeInstanceOf(WhatsAppApiError);
  });

  it('should fail when the answer has no session id or no handle', async () => {
    await expect(build({}).client.uploadResumable(params)).rejects.toBeInstanceOf(WhatsAppApiError);
    await expect(build({ id: 's' }, {}).client.uploadResumable(params)).rejects.toBeInstanceOf(WhatsAppApiError);
  });

  it('should validate the inputs', async () => {
    const { client } = build({});

    await expect(client.uploadResumable({ ...params, appId: ' ' })).rejects.toBeInstanceOf(WhatsAppValidationError);
    await expect(client.uploadResumable({ ...params, content: new Uint8Array() })).rejects.toBeInstanceOf(
      WhatsAppValidationError,
    );
  });
});
