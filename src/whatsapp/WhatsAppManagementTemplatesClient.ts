import { isJsonArray, isJsonObject, type JsonValue } from './Json.js';
import { WhatsAppValidationError } from './WhatsAppErrors.js';
import { WhatsAppManagementAccountStateClient } from './WhatsAppManagementAccountStateClient.js';
import type { ListMessageTemplatesResult, MessageTemplateSummary } from './WhatsAppManagementTypes.js';
import type {
  CreateMessageTemplateBody,
  CreateMessageTemplateResult,
  DeleteMessageTemplateResult,
  ListMessageTemplatesParams,
  UpdateMessageTemplateBody,
  WhatsAppMessageTemplate,
  WhatsAppMessageTemplateComponent,
  WhatsAppTemplateCategory,
  WhatsAppTemplateStatus,
} from './WhatsAppTemplateTypes.js';
import { buildGraphUrl, isNonEmptyString } from './whatsAppUtils.js';

/**
 * Message template CRUD of a WABA (list, create, update, delete, get by id or name).
 */
export class WhatsAppManagementTemplatesClient extends WhatsAppManagementAccountStateClient {
  protected static parsePaging(
    raw: JsonValue | undefined,
  ):
    | {
        cursors?: { before?: string; after?: string };
        next?: string;
      }
    | undefined {
    if (!isJsonObject(raw)) return undefined;

    const pagingValue = raw['paging'];
    if (!isJsonObject(pagingValue)) return undefined;

    const cursorsValue = pagingValue['cursors'];
    const nextValue = pagingValue['next'];

    const cursors = isJsonObject(cursorsValue) ? cursorsValue : undefined;

    return {
      cursors:
        cursors
          ? {
              before: isNonEmptyString(cursors['before'])
                ? String(cursors['before'])
                : undefined,
              after: isNonEmptyString(cursors['after'])
                ? String(cursors['after'])
                : undefined,
            }
          : undefined,
      next: isNonEmptyString(nextValue) ? String(nextValue) : undefined,
    };
  }

  protected async resolveTemplateId(
    wabaId: string,
    templateNameOrId: string,
  ): Promise<string | null> {
    if (/^\d+$/.test(templateNameOrId)) return templateNameOrId;

    const result = await this.listMessageTemplates({
      wabaId,
      name: templateNameOrId,
      fields: ['id', 'name'],
      limit: 1,
    });

    const match = result.templates.find((t) => t?.id && t?.name === templateNameOrId);
    return match?.id ? String(match.id) : null;
  }

  async listMessageTemplates(
    params: ListMessageTemplatesParams,
  ): Promise<ListMessageTemplatesResult> {
    if (!isNonEmptyString(params?.wabaId)) {
      throw new WhatsAppValidationError('WhatsApp WABA ID is required');
    }
  
    const url = buildGraphUrl(
      this.baseUrl,
      this.apiVersion,
      `${params.wabaId}/message_templates`,
      {
        fields:
          params.fields && params.fields.length > 0
            ? params.fields.join(',')
            : undefined,
        limit:
          typeof params.limit === 'number' && Number.isFinite(params.limit)
            ? String(params.limit)
            : undefined,
        name: isNonEmptyString(params.name) ? params.name : undefined,
        status: isNonEmptyString(params.status) ? params.status : undefined,
      },
    );
  
    const body = await this.requestJson(url, { method: 'GET' });

    const dataValue = isJsonObject(body) ? body['data'] : undefined;
    const data = isJsonArray(dataValue) ? dataValue : [];
  
    const templates: MessageTemplateSummary[] = data.map((item) => {
      if (!isJsonObject(item)) return {};

      return {
        id: isNonEmptyString(item['id']) ? String(item['id']) : undefined,
        name: isNonEmptyString(item['name']) ? String(item['name']) : undefined,
        category: isNonEmptyString(item['category'])
          ? String(item['category'])
          : undefined,
        status: isNonEmptyString(item['status']) ? String(item['status']) : undefined,
      };
    });
  
    const paging = WhatsAppManagementTemplatesClient.parsePaging(body);

    return { templates, paging, raw: body };
  }

  async createMessageTemplate(
    wabaId: string,
    body: CreateMessageTemplateBody,
  ): Promise<CreateMessageTemplateResult> {
    if (!isNonEmptyString(wabaId)) {
      throw new WhatsAppValidationError('WhatsApp WABA ID is required');
    }

    if (!isNonEmptyString(body?.name)) {
      throw new WhatsAppValidationError('WhatsApp template name is required');
    }

    if (!isNonEmptyString(body?.language)) {
      throw new WhatsAppValidationError('WhatsApp template language is required');
    }

    if (!isNonEmptyString(body?.category)) {
      throw new WhatsAppValidationError('WhatsApp template category is required');
    }

    if (!Array.isArray(body?.components) || body.components.length === 0) {
      throw new WhatsAppValidationError('WhatsApp template components are required');
    }

    const url = buildGraphUrl(
      this.baseUrl,
      this.apiVersion,
      `${wabaId}/message_templates`,
    );

    const raw = await this.requestJson(url, { method: 'POST', body });
    const parsed = isJsonObject(raw) ? raw : undefined;

    return {
      id: isNonEmptyString(parsed?.['id']) ? String(parsed?.['id']) : undefined,
      name: isNonEmptyString(parsed?.['name']) ? String(parsed?.['name']) : undefined,
      status: isNonEmptyString(parsed?.['status'])
        ? (String(parsed?.['status']) as WhatsAppTemplateStatus)
        : undefined,
      category: isNonEmptyString(parsed?.['category'])
        ? (String(parsed?.['category']) as WhatsAppTemplateCategory)
        : undefined,
      language: isNonEmptyString(parsed?.['language'])
        ? String(parsed?.['language'])
        : undefined,
      raw,
    };
  }

  async updateMessageTemplate(
    wabaId: string,
    templateNameOrId: string,
    body: UpdateMessageTemplateBody,
  ): Promise<CreateMessageTemplateResult> {
    if (!isNonEmptyString(wabaId)) {
      throw new WhatsAppValidationError('WhatsApp WABA ID is required');
    }

    if (!isNonEmptyString(templateNameOrId)) {
      throw new WhatsAppValidationError('WhatsApp template id or name is required');
    }

    const templateId = await this.resolveTemplateId(wabaId, templateNameOrId);
    if (!templateId) {
      throw new WhatsAppValidationError('WhatsApp template was not found');
    }

    const url = buildGraphUrl(this.baseUrl, this.apiVersion, templateId);
    const raw = await this.requestJson(url, { method: 'POST', body });

    const parsed = isJsonObject(raw) ? raw : undefined;
    return {
      id: isNonEmptyString(parsed?.['id']) ? String(parsed?.['id']) : undefined,
      name: isNonEmptyString(parsed?.['name']) ? String(parsed?.['name']) : undefined,
      status: isNonEmptyString(parsed?.['status'])
        ? (String(parsed?.['status']) as WhatsAppTemplateStatus)
        : undefined,
      category: isNonEmptyString(parsed?.['category'])
        ? (String(parsed?.['category']) as WhatsAppTemplateCategory)
        : undefined,
      language: isNonEmptyString(parsed?.['language'])
        ? String(parsed?.['language'])
        : undefined,
      raw,
    };
  }

  async deleteMessageTemplate(
    wabaId: string,
    templateNameOrId: string,
  ): Promise<DeleteMessageTemplateResult> {
    if (!isNonEmptyString(wabaId)) {
      throw new WhatsAppValidationError('WhatsApp WABA ID is required');
    }

    if (!isNonEmptyString(templateNameOrId)) {
      throw new WhatsAppValidationError('WhatsApp template id or name is required');
    }

    const templateId = await this.resolveTemplateId(wabaId, templateNameOrId);
    if (!templateId) {
      throw new WhatsAppValidationError('WhatsApp template was not found');
    }

    const url = buildGraphUrl(this.baseUrl, this.apiVersion, templateId);
    const raw = await this.requestJson(url, { method: 'DELETE' });

    const parsed = isJsonObject(raw) ? raw : undefined;
    return {
      success: parsed?.['success'] === true,
      raw,
    };
  }

  async getMessageTemplate(
    wabaId: string,
    templateNameOrId: string,
  ): Promise<WhatsAppMessageTemplate | null> {
    if (!isNonEmptyString(wabaId)) {
      throw new WhatsAppValidationError('WhatsApp WABA ID is required');
    }

    if (!isNonEmptyString(templateNameOrId)) {
      throw new WhatsAppValidationError('WhatsApp template id or name is required');
    }

    const templateId = await this.resolveTemplateId(wabaId, templateNameOrId);
    if (!templateId) return null;

    const url = buildGraphUrl(this.baseUrl, this.apiVersion, templateId);
    const raw = await this.requestJson(url, { method: 'GET' });

    const parsed = isJsonObject(raw) ? raw : undefined;
    const componentsValue = parsed?.['components'];
    const components = isJsonArray(componentsValue)
      ? componentsValue
          .filter(isJsonObject)
          .map((component): WhatsAppMessageTemplateComponent => {
            const typeValue = component['type'];
            return {
              type: isNonEmptyString(typeValue)
                ? (String(typeValue) as WhatsAppMessageTemplateComponent['type'])
                : 'BODY',
              format: isNonEmptyString(component['format'])
                ? (String(component['format']) as WhatsAppMessageTemplateComponent['format'])
                : undefined,
              text: isNonEmptyString(component['text']) ? String(component['text']) : undefined,
              example: component['example'],
              buttons: isJsonArray(component['buttons']) ? component['buttons'] : undefined,
            };
          })
      : [];

    const name = isNonEmptyString(parsed?.['name'])
      ? String(parsed?.['name'])
      : templateNameOrId;

    const language = isNonEmptyString(parsed?.['language'])
      ? String(parsed?.['language'])
      : 'pt_BR';

    if (!isNonEmptyString(name) || !isNonEmptyString(language)) return null;

    return {
      id: templateId,
      name,
      language,
      category: isNonEmptyString(parsed?.['category'])
        ? (String(parsed?.['category']) as WhatsAppTemplateCategory)
        : undefined,
      status: isNonEmptyString(parsed?.['status'])
        ? (String(parsed?.['status']) as WhatsAppTemplateStatus)
        : undefined,
      components,
    };
  }
}
