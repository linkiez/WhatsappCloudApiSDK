import type { FormData as UndiciFormData } from 'undici';

import { WhatsAppApiError, WhatsAppValidationError } from './WhatsAppErrors';
import WhatsAppManagementClient from './WhatsAppManagementService';
import { createMockTransport, jsonBodyOf } from './testSupport';

function build(...replies: Parameters<typeof createMockTransport>) {
  const transport = createMockTransport(...replies);
  const client = new WhatsAppManagementClient({
    accessToken: 'tok',
    apiVersion: 'v27.0',
    requestFn: transport.requestFn,
  });
  return { client, calls: transport.calls };
}

describe('WhatsApp Flows management', () => {
  it('should create a flow with the JSON stringified and categories', async () => {
    const { client, calls } = build({ id: 'F1', success: true, validation_errors: [] });

    const result = await client.createFlow('W1', {
      name: 'Pesquisa',
      categories: ['SURVEY'],
      flowJson: { version: '7.0', screens: [] },
      endpointUri: 'https://x.com/flow',
    });

    expect(calls[0]?.url).toBe('https://graph.facebook.com/v27.0/W1/flows');
    expect(jsonBodyOf(calls[0])).toEqual({
      name: 'Pesquisa',
      categories: ['SURVEY'],
      flow_json: JSON.stringify({ version: '7.0', screens: [] }),
      endpoint_uri: 'https://x.com/flow',
    });
    expect(result).toMatchObject({ id: 'F1', success: true, validationErrors: [] });
  });

  it('should clone a flow and require a name and a category', async () => {
    const { client, calls } = build({ id: 'F2' });

    await client.createFlow('W1', { name: 'Copia', categories: ['OTHER'], cloneFlowId: 'F1', publish: false });
    expect(jsonBodyOf(calls[0])).toMatchObject({ clone_flow_id: 'F1', publish: false });

    await expect(client.createFlow('W1', { name: '', categories: ['OTHER'] })).rejects.toBeInstanceOf(
      WhatsAppValidationError,
    );
    await expect(client.createFlow('W1', { name: 'x', categories: [] })).rejects.toBeInstanceOf(
      WhatsAppValidationError,
    );
  });

  it('should update flow metadata', async () => {
    const { client, calls } = build({ success: true });

    const result = await client.updateFlow('F1', { name: 'Novo', endpointUri: 'https://y.com', applicationId: 'A1' });

    expect(calls[0]?.url).toBe('https://graph.facebook.com/v27.0/F1');
    expect(jsonBodyOf(calls[0])).toEqual({ name: 'Novo', endpoint_uri: 'https://y.com', application_id: 'A1' });
    expect(result.success).toBe(true);
  });

  it('should upload the flow JSON as multipart with FLOW_JSON asset type', async () => {
    const { client, calls } = build({ success: true, validation_errors: [{ error: 'INVALID_PROPERTY' }] });

    const result = await client.uploadFlowAssets('F1', { version: '7.0', screens: [] });

    expect(calls[0]?.url).toBe('https://graph.facebook.com/v27.0/F1/assets');
    expect(calls[0]?.init.method).toBe('POST');
    expect(calls[0]?.init.headers).toEqual({ Authorization: 'Bearer tok' });
    const form = calls[0]?.init.body as UndiciFormData;
    expect(form.get('name')).toBe('flow.json');
    expect(form.get('asset_type')).toBe('FLOW_JSON');
    const file = form.get('file') as unknown as Blob;
    expect(await file.text()).toBe(JSON.stringify({ version: '7.0', screens: [] }));
    expect(result.validationErrors).toEqual([{ error: 'INVALID_PROPERTY' }]);
  });

  it('should publish, deprecate and delete a flow', async () => {
    const { client, calls } = build({ success: true });

    await client.publishFlow('F1');
    await client.deprecateFlow('F1');
    await client.deleteFlow('F1');

    expect(calls.map((c) => [c.init.method, c.url])).toEqual([
      ['POST', 'https://graph.facebook.com/v27.0/F1/publish'],
      ['POST', 'https://graph.facebook.com/v27.0/F1/deprecate'],
      ['DELETE', 'https://graph.facebook.com/v27.0/F1'],
    ]);
  });

  it('should list flows of a WABA with paging', async () => {
    const { client, calls } = build({
      data: [{ id: 'F1', name: 'a', status: 'DRAFT', categories: ['SURVEY'], validation_errors: [] }],
      paging: { cursors: { after: 'X' } },
    });

    const result = await client.listFlows('W1', { limit: 10 });

    expect(calls[0]?.url).toBe('https://graph.facebook.com/v27.0/W1/flows?limit=10');
    expect(result.flows[0]).toMatchObject({ id: 'F1', status: 'DRAFT', categories: ['SURVEY'] });
    expect(result.paging?.cursors?.after).toBe('X');
  });

  it('should get a flow with requested fields', async () => {
    const { client, calls } = build({ id: 'F1', name: 'a', status: 'PUBLISHED', categories: [], validation_errors: [] });

    const flow = await client.getFlow('F1', ['id', 'status', 'preview']);

    expect(calls[0]?.url).toBe('https://graph.facebook.com/v27.0/F1?fields=id%2Cstatus%2Cpreview');
    expect(flow.status).toBe('PUBLISHED');
  });

  it('should surface Graph errors', async () => {
    const { client } = build([400, { error: { code: 100, message: 'Flow name is not unique' } }]);

    await expect(client.publishFlow('F1')).rejects.toBeInstanceOf(WhatsAppApiError);
  });
});
