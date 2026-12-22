import { isJsonArray, isJsonObject, type JsonValue } from './Json.js';
import { WhatsAppValidationError } from './WhatsAppErrors.js';
import { WhatsAppManagementTemplatesClient } from './WhatsAppManagementTemplatesClient.js';
import type {
  CreateMessageTemplateResult,
  CreateTemplateFromLibraryBody,
  ListLibraryTemplatesParams,
  ListLibraryTemplatesResult,
  PreviewAuthenticationTemplatesParams,
  PreviewAuthenticationTemplatesResult,
  UnpauseTemplateResult,
  WhatsAppLibraryTemplate,
  WhatsAppTemplateArchiveResult,
} from './WhatsAppTemplateTypes.js';
import { isNonEmptyString } from './whatsAppUtils.js';

const MAX_ARCHIVE_IDS = 100;

function text(value: JsonValue | undefined): string | undefined {
  return isNonEmptyString(value) ? value : undefined;
}

function requireWaba(wabaId: string): void {
  if (!isNonEmptyString(wabaId)) throw new WhatsAppValidationError('WhatsApp WABA ID is required');
}

/**
 * Template tooling beyond CRUD: library, authentication previews, archive/unarchive and unpause.
 */
export class WhatsAppManagementTemplateToolsClient extends WhatsAppManagementTemplatesClient {
  /**
   * Browses Meta's template library (`/message_template_library`, not tied to a WABA).
   *
   * @param params - Search filters and paging
   * @returns Library templates and paging
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async listLibraryTemplates(params: ListLibraryTemplatesParams = {}): Promise<ListLibraryTemplatesResult> {
    const raw = await this.requestJson(
      this.graphUrl('message_template_library', {
        search: params.search,
        topic: params.topic,
        usecase: params.usecase,
        industry: params.industry,
        language: params.language,
        name: params.name,
        limit: typeof params.limit === 'number' ? String(params.limit) : undefined,
        after: params.after,
      }),
      { method: 'GET' },
    );

    const data = isJsonObject(raw) && isJsonArray(raw['data']) ? raw['data'] : [];
    const templates = data.map((item): WhatsAppLibraryTemplate => {
      const entry = isJsonObject(item) ? item : {};
      return {
        name: text(entry['name']),
        language: text(entry['language']),
        category: text(entry['category']),
        topic: text(entry['topic']),
        usecase: text(entry['usecase']),
        ...(isJsonArray(entry['industry'])
          ? { industry: entry['industry'].filter((v): v is string => typeof v === 'string') }
          : {}),
        raw: item,
      };
    });

    return { templates, paging: WhatsAppManagementTemplatesClient.parsePaging(raw), raw };
  }

  /**
   * Creates a template in the WABA from a library template.
   *
   * @param wabaId - WABA id
   * @param body - Name, language, category and library customisation
   * @returns The created template summary
   * @throws {WhatsAppValidationError} When a required field is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async createTemplateFromLibrary(
    wabaId: string,
    body: CreateTemplateFromLibraryBody,
  ): Promise<CreateMessageTemplateResult> {
    requireWaba(wabaId);
    for (const [label, value] of [
      ['name', body?.name],
      ['language', body?.language],
      ['category', body?.category],
      ['library template name', body?.libraryTemplateName],
    ] as const) {
      if (!isNonEmptyString(value)) throw new WhatsAppValidationError(`WhatsApp template ${label} is required`);
    }

    const raw = await this.requestJson(this.graphUrl(`${wabaId}/message_templates`), {
      method: 'POST',
      body: {
        name: body.name,
        language: body.language,
        category: body.category,
        library_template_name: body.libraryTemplateName,
        ...(body.libraryTemplateButtonInputs
          ? { library_template_button_inputs: JSON.stringify(body.libraryTemplateButtonInputs) }
          : {}),
        ...(body.libraryTemplateBodyInputs ? { library_template_body_inputs: body.libraryTemplateBodyInputs } : {}),
      },
    });

    return WhatsAppManagementTemplatesClient.parseTemplateResult(raw);
  }

  /**
   * Previews authentication templates (`/message_template_previews`).
   *
   * @param params - WABA, locales and optional OTP settings
   * @returns The previews returned by Meta
   * @throws {WhatsAppValidationError} When the WABA or the locales are missing
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async previewAuthenticationTemplates(
    params: PreviewAuthenticationTemplatesParams,
  ): Promise<PreviewAuthenticationTemplatesResult> {
    requireWaba(params?.wabaId);
    if (!Array.isArray(params.languages) || params.languages.length === 0) {
      throw new WhatsAppValidationError('WhatsApp template preview languages are required');
    }

    const raw = await this.requestJson(
      this.graphUrl(`${params.wabaId}/message_template_previews`, {
        category: 'AUTHENTICATION',
        language: params.languages.join(','),
        add_security_recommendation:
          params.addSecurityRecommendation === undefined ? undefined : String(params.addSecurityRecommendation),
        code_expiration_minutes:
          params.codeExpirationMinutes === undefined ? undefined : String(params.codeExpirationMinutes),
        button_types: params.buttonTypes?.join(','),
      }),
      { method: 'GET' },
    );

    return { previews: isJsonObject(raw) && isJsonArray(raw['data']) ? raw['data'] : [], raw };
  }

  /**
   * Archives templates (up to 100 ids per call).
   *
   * @param wabaId - WABA id
   * @param templateIds - Template ids
   * @returns Ids archived and a map of failures
   * @throws {WhatsAppValidationError} When the list is empty or over 100 ids
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async archiveTemplates(wabaId: string, templateIds: string[]): Promise<WhatsAppTemplateArchiveResult> {
    return this.changeArchive(wabaId, templateIds, 'archive', 'archived_templates');
  }

  /**
   * Unarchives templates (up to 100 ids per call).
   *
   * @param wabaId - WABA id
   * @param templateIds - Template ids
   * @returns Ids unarchived and a map of failures
   * @throws {WhatsAppValidationError} When the list is empty or over 100 ids
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async unarchiveTemplates(wabaId: string, templateIds: string[]): Promise<WhatsAppTemplateArchiveResult> {
    return this.changeArchive(wabaId, templateIds, 'unarchive', 'unarchived_templates');
  }

  /**
   * Unpauses a paused template.
   *
   * @param templateId - Template id
   * @returns Whether Meta accepted the request
   * @throws {WhatsAppValidationError} When the id is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async unpauseTemplate(templateId: string): Promise<UnpauseTemplateResult> {
    if (!isNonEmptyString(templateId)) throw new WhatsAppValidationError('WhatsApp template id is required');
    const raw = await this.requestJson(this.graphUrl(`${encodeURIComponent(templateId)}/unpause`), { method: 'POST' });
    return { success: isJsonObject(raw) && raw['success'] === true, raw };
  }

  private async changeArchive(
    wabaId: string,
    templateIds: string[],
    action: 'archive' | 'unarchive',
    changedKey: 'archived_templates' | 'unarchived_templates',
  ): Promise<WhatsAppTemplateArchiveResult> {
    requireWaba(wabaId);
    if (!Array.isArray(templateIds) || templateIds.length === 0) {
      throw new WhatsAppValidationError('WhatsApp template ids are required');
    }
    if (templateIds.length > MAX_ARCHIVE_IDS) {
      throw new WhatsAppValidationError(`WhatsApp ${action} accepts at most ${MAX_ARCHIVE_IDS} templates per call`);
    }

    const raw = await this.requestJson(this.graphUrl(`${wabaId}/message_templates/${action}`), {
      method: 'POST',
      body: { hsm_ids: templateIds },
    });

    const root = isJsonObject(raw) ? raw : undefined;
    const failedRaw = root?.['failed_templates'];
    const failed: Record<string, string> = {};
    if (isJsonObject(failedRaw)) {
      for (const [id, reason] of Object.entries(failedRaw)) failed[id] = String(reason);
    }

    return {
      changed: isJsonArray(root?.[changedKey]) ? root[changedKey].map(String) : [],
      failed,
      raw,
    };
  }
}
