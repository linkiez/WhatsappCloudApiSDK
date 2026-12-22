import { FormData } from 'undici';

import { isJsonArray, isJsonObject, type JsonObject, type JsonValue } from './Json.js';
import { WhatsAppValidationError } from './WhatsAppErrors.js';
import type {
  CreateFlowBody,
  CreateFlowResult,
  FlowActionResult,
  ListFlowsParams,
  ListFlowsResult,
  UpdateFlowBody,
  UploadFlowAssetsResult,
  WhatsAppFlowJson,
  WhatsAppFlowSummary,
} from './WhatsAppFlowTypes.js';
import { WhatsAppManagementTemplateToolsClient } from './WhatsAppManagementTemplateToolsClient.js';
import { isNonEmptyString } from './whatsAppUtils.js';

function requireId(value: string, label: string): void {
  if (!isNonEmptyString(value)) throw new WhatsAppValidationError(`WhatsApp ${label} is required`);
}

function serialiseFlowJson(flowJson: WhatsAppFlowJson): string {
  return typeof flowJson === 'string' ? flowJson : JSON.stringify(flowJson);
}

function validationErrorsOf(raw: JsonValue | undefined): JsonValue[] {
  return isJsonObject(raw) && isJsonArray(raw['validation_errors']) ? raw['validation_errors'] : [];
}

function successOf(raw: JsonValue | undefined): boolean {
  return isJsonObject(raw) && raw['success'] === true;
}

function toSummary(item: JsonValue): WhatsAppFlowSummary {
  const entry = isJsonObject(item) ? item : {};
  return {
    id: isNonEmptyString(entry['id']) ? entry['id'] : undefined,
    name: isNonEmptyString(entry['name']) ? entry['name'] : undefined,
    status: isNonEmptyString(entry['status']) ? entry['status'] : undefined,
    categories: isJsonArray(entry['categories'])
      ? entry['categories'].filter((c): c is string => typeof c === 'string')
      : [],
    validationErrors: validationErrorsOf(entry),
    raw: item,
  };
}

/**
 * WhatsApp Flows management: create, update, upload the Flow JSON, publish, deprecate, delete, list and read.
 */
export class WhatsAppManagementFlowsClient extends WhatsAppManagementTemplateToolsClient {
  /**
   * Creates a Flow in the WABA (status `DRAFT` unless `publish` is set).
   *
   * @param wabaId - WABA id
   * @param body - Name, categories and optional Flow JSON / clone source
   * @returns The new flow id and the validation errors of the Flow JSON
   * @throws {WhatsAppValidationError} When the name or the categories are missing
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async createFlow(wabaId: string, body: CreateFlowBody): Promise<CreateFlowResult> {
    requireId(wabaId, 'WABA ID');
    requireId(body?.name, 'flow name');
    if (!Array.isArray(body.categories) || body.categories.length === 0) {
      throw new WhatsAppValidationError('WhatsApp flow categories are required');
    }

    const raw = await this.requestJson(this.graphUrl(`${wabaId}/flows`), {
      method: 'POST',
      body: {
        name: body.name,
        categories: body.categories,
        ...(body.flowJson === undefined ? {} : { flow_json: serialiseFlowJson(body.flowJson) }),
        ...(body.publish === undefined ? {} : { publish: body.publish }),
        ...(isNonEmptyString(body.cloneFlowId) ? { clone_flow_id: body.cloneFlowId } : {}),
        ...(isNonEmptyString(body.endpointUri) ? { endpoint_uri: body.endpointUri } : {}),
      },
    });

    const id = isJsonObject(raw) && isNonEmptyString(raw['id']) ? raw['id'] : undefined;
    return { id, success: successOf(raw) || id !== undefined, validationErrors: validationErrorsOf(raw), raw };
  }

  /**
   * Updates the metadata of a draft Flow.
   *
   * @param flowId - Flow id
   * @param body - Fields to change
   * @returns Whether Meta accepted the update
   * @throws {WhatsAppValidationError} When the id is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async updateFlow(flowId: string, body: UpdateFlowBody): Promise<FlowActionResult> {
    requireId(flowId, 'flow id');
    const raw = await this.requestJson(this.graphUrl(encodeURIComponent(flowId)), {
      method: 'POST',
      body: {
        ...(isNonEmptyString(body?.name) ? { name: body.name } : {}),
        ...(body?.categories ? { categories: body.categories } : {}),
        ...(isNonEmptyString(body?.endpointUri) ? { endpoint_uri: body.endpointUri } : {}),
        ...(isNonEmptyString(body?.applicationId) ? { application_id: body.applicationId } : {}),
      },
    });
    return { success: successOf(raw), raw };
  }

  /**
   * Uploads the Flow JSON of a draft Flow (multipart asset `flow.json`, type `FLOW_JSON`, up to 10 MB).
   *
   * @param flowId - Flow id
   * @param flowJson - Flow JSON as object or string
   * @returns Success flag and the validation errors found in the JSON
   * @throws {WhatsAppValidationError} When the id is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async uploadFlowAssets(flowId: string, flowJson: WhatsAppFlowJson): Promise<UploadFlowAssetsResult> {
    requireId(flowId, 'flow id');
    const form = new FormData();
    form.append('name', 'flow.json');
    form.append('asset_type', 'FLOW_JSON');
    form.append('file', new Blob([serialiseFlowJson(flowJson)], { type: 'application/json' }), 'flow.json');

    const raw = await this.requestForm(this.graphUrl(`${encodeURIComponent(flowId)}/assets`), form);
    return { success: successOf(raw), validationErrors: validationErrorsOf(raw), raw };
  }

  /**
   * Publishes a Flow (it can no longer be edited or deleted afterwards).
   *
   * @param flowId - Flow id
   * @returns Whether Meta accepted the request
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response (for example validation errors)
   */
  async publishFlow(flowId: string): Promise<FlowActionResult> {
    return this.flowAction(flowId, 'POST', 'publish');
  }

  /**
   * Deprecates a published Flow.
   *
   * @param flowId - Flow id
   * @returns Whether Meta accepted the request
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async deprecateFlow(flowId: string): Promise<FlowActionResult> {
    return this.flowAction(flowId, 'POST', 'deprecate');
  }

  /**
   * Deletes a Flow (only while it is a draft).
   *
   * @param flowId - Flow id
   * @returns Whether Meta accepted the request
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async deleteFlow(flowId: string): Promise<FlowActionResult> {
    return this.flowAction(flowId, 'DELETE');
  }

  /**
   * Lists the Flows of a WABA.
   *
   * @param wabaId - WABA id
   * @param params - Page size and cursor (optional)
   * @returns Flow summaries and paging
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async listFlows(wabaId: string, params: ListFlowsParams = {}): Promise<ListFlowsResult> {
    requireId(wabaId, 'WABA ID');
    const raw = await this.requestJson(
      this.graphUrl(`${wabaId}/flows`, {
        limit: typeof params.limit === 'number' ? String(params.limit) : undefined,
        after: params.after,
      }),
      { method: 'GET' },
    );
    const data = isJsonObject(raw) && isJsonArray(raw['data']) ? raw['data'] : [];
    return { flows: data.map(toSummary), paging: WhatsAppManagementFlowsClient.parsePaging(raw), raw };
  }

  /**
   * Reads one Flow. Without `fields` Meta returns id, name, status, categories and validation_errors.
   *
   * @param flowId - Flow id
   * @param fields - Extra fields such as `preview`, `json_version`, `endpoint_uri`, `health_status`
   * @returns The flow summary
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async getFlow(flowId: string, fields?: string[]): Promise<WhatsAppFlowSummary> {
    requireId(flowId, 'flow id');
    const raw = await this.requestJson(
      this.graphUrl(encodeURIComponent(flowId), { fields: fields && fields.length > 0 ? fields.join(',') : undefined }),
      { method: 'GET' },
    );
    return toSummary(raw ?? ({} as JsonObject));
  }

  private async flowAction(flowId: string, method: 'POST' | 'DELETE', action?: string): Promise<FlowActionResult> {
    requireId(flowId, 'flow id');
    const raw = await this.requestJson(this.graphUrl(action ? `${encodeURIComponent(flowId)}/${action}` : encodeURIComponent(flowId)), { method });
    return { success: successOf(raw), raw };
  }
}
