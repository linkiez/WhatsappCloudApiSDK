import { isJsonArray, isJsonObject, type JsonObject, type JsonValue } from './Json.js';
import { WhatsAppValidationError } from './WhatsAppErrors.js';
import { WhatsAppManagementRegistrationClient } from './WhatsAppManagementRegistrationClient.js';
import type {
  ConversationalAutomation,
  CreateQrLinkParams,
  GetConversationalAutomationResult,
  GetProfileResult,
  ListQrLinksParams,
  ListQrLinksResult,
  SetConversationalAutomationParams,
  UpdateProfileParams,
  WhatsAppQrLink,
  WhatsAppSuccessResult,
} from './WhatsAppPhoneAdminTypes.js';
import { isNonEmptyString } from './whatsAppUtils.js';

const PROFILE_FIELDS = ['about', 'address', 'description', 'email', 'profile_picture_url', 'websites', 'vertical'];
const MAX_ABOUT = 139;
const MAX_ADDRESS = 256;
const MAX_COMMANDS = 30;
const MAX_COMMAND_NAME = 32;
const MAX_COMMAND_DESCRIPTION = 256;
const MAX_PROMPTS = 4;
const MAX_PROMPT = 80;
const MAX_QR_MESSAGE = 140;

function str(value: JsonValue | undefined): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function requirePhoneId(phoneNumberId: string): void {
  if (!isNonEmptyString(phoneNumberId)) throw new WhatsAppValidationError('WhatsApp phoneNumberId is required');
}

function checkMax(value: string | undefined, max: number, label: string): void {
  if (value !== undefined && value.length > max) {
    throw new WhatsAppValidationError(`WhatsApp ${label} accepts up to ${max} characters`);
  }
}

function toQrLink(entry: JsonValue | undefined): WhatsAppQrLink {
  const item = isJsonObject(entry) ? entry : {};
  return {
    code: str(item['code']) ?? '',
    ...(str(item['prefilled_message']) ? { prefilledMessage: str(item['prefilled_message']) } : {}),
    ...(str(item['deep_link_url']) ? { deepLinkUrl: str(item['deep_link_url']) } : {}),
    ...(str(item['qr_image_url']) ? { qrImageUrl: str(item['qr_image_url']) } : {}),
  };
}

/**
 * Phone number presentation: business profile, conversational automation (commands and ice breakers) and QR links.
 */
export class WhatsAppManagementProfileClient extends WhatsAppManagementRegistrationClient {
  /**
   * Reads the business profile of a number.
   *
   * @param phoneNumberId - Phone number id
   * @param fields - Profile fields (defaults to all)
   * @returns The profile
   * @throws {WhatsAppValidationError} When the id is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async getProfile(phoneNumberId: string, fields: string[] = PROFILE_FIELDS): Promise<GetProfileResult> {
    requirePhoneId(phoneNumberId);
    const raw = await this.requestJson(
      this.graphUrl(`${phoneNumberId}/whatsapp_business_profile`, { fields: fields.join(',') }),
      { method: 'GET' },
    );
    const first = isJsonObject(raw) && isJsonArray(raw['data']) ? raw['data'][0] : undefined;
    const item = isJsonObject(first) ? first : {};

    return {
      profile: {
        about: str(item['about']),
        address: str(item['address']),
        description: str(item['description']),
        email: str(item['email']),
        profilePictureUrl: str(item['profile_picture_url']),
        websites: isJsonArray(item['websites']) ? item['websites'].filter((w): w is string => typeof w === 'string') : [],
        vertical: str(item['vertical']),
      },
      raw,
    };
  }

  /**
   * Updates the business profile of a number.
   *
   * @param phoneNumberId - Phone number id
   * @param params - Fields to change; `profilePictureHandle` comes from `WhatsAppMediaClient.uploadResumable`
   * @returns Whether Meta accepted the update
   * @throws {WhatsAppValidationError} When the id is blank or a text is out of range
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async updateProfile(phoneNumberId: string, params: UpdateProfileParams): Promise<WhatsAppSuccessResult> {
    requirePhoneId(phoneNumberId);
    checkMax(params?.about, MAX_ABOUT, 'about');
    checkMax(params?.address, MAX_ADDRESS, 'address');

    const raw = await this.requestJson(this.graphUrl(`${phoneNumberId}/whatsapp_business_profile`), {
      method: 'POST',
      body: {
        messaging_product: 'whatsapp',
        ...(params.about === undefined ? {} : { about: params.about }),
        ...(params.address === undefined ? {} : { address: params.address }),
        ...(params.description === undefined ? {} : { description: params.description }),
        ...(params.email === undefined ? {} : { email: params.email }),
        ...(params.vertical === undefined ? {} : { vertical: params.vertical }),
        ...(params.websites === undefined ? {} : { websites: params.websites }),
        ...(params.profilePictureHandle === undefined ? {} : { profile_picture_handle: params.profilePictureHandle }),
      },
    });
    return { success: isJsonObject(raw) && raw['success'] === true, raw };
  }

  /**
   * Reads the commands and ice breakers configured for a number.
   *
   * @param phoneNumberId - Phone number id
   * @returns Commands and prompts
   * @throws {WhatsAppValidationError} When the id is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async getConversationalAutomation(phoneNumberId: string): Promise<GetConversationalAutomationResult> {
    requirePhoneId(phoneNumberId);
    const raw = await this.requestJson(this.graphUrl(phoneNumberId, { fields: 'conversational_automation' }), {
      method: 'GET',
    });
    const automation = isJsonObject(raw) && isJsonObject(raw['conversational_automation'])
      ? raw['conversational_automation']
      : {};

    const result: ConversationalAutomation = {
      ...(typeof automation['enable_welcome_message'] === 'boolean'
        ? { enableWelcomeMessage: automation['enable_welcome_message'] }
        : {}),
      commands: (isJsonArray(automation['commands']) ? automation['commands'] : [])
        .filter(isJsonObject)
        .map((c) => ({ name: str(c['command_name']) ?? '', description: str(c['command_description']) ?? '' })),
      prompts: (isJsonArray(automation['prompts']) ? automation['prompts'] : []).filter(
        (p): p is string => typeof p === 'string',
      ),
    };
    return { ...result, raw };
  }

  /**
   * Sets the welcome message switch, the commands (up to 30) and the ice breakers (up to 4) shown in the chat.
   * A list that is passed, even empty, replaces what Meta holds.
   *
   * @param phoneNumberId - Phone number id
   * @param params - `enableWelcomeMessage`, commands and/or prompts
   * @returns Whether Meta accepted the configuration
   * @throws {WhatsAppValidationError} When the id is blank or a limit is exceeded
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async setConversationalAutomation(
    phoneNumberId: string,
    params: SetConversationalAutomationParams,
  ): Promise<WhatsAppSuccessResult> {
    requirePhoneId(phoneNumberId);
    if ((params?.commands?.length ?? 0) > MAX_COMMANDS) {
      throw new WhatsAppValidationError(`WhatsApp accepts at most ${MAX_COMMANDS} commands`);
    }
    if ((params?.prompts?.length ?? 0) > MAX_PROMPTS) {
      throw new WhatsAppValidationError(`WhatsApp accepts at most ${MAX_PROMPTS} ice breakers`);
    }
    for (const command of params?.commands ?? []) {
      checkMax(command.name, MAX_COMMAND_NAME, 'command name');
      checkMax(command.description, MAX_COMMAND_DESCRIPTION, 'command description');
    }
    for (const prompt of params?.prompts ?? []) checkMax(prompt, MAX_PROMPT, 'ice breaker');

    const raw = await this.requestJson(this.graphUrl(`${phoneNumberId}/conversational_automation`), {
      method: 'POST',
      body: {
        ...(params.enableWelcomeMessage === undefined ? {} : { enable_welcome_message: params.enableWelcomeMessage }),
        ...(params.commands
          ? {
              commands: params.commands.map(
                (c): JsonObject => ({ command_name: c.name, command_description: c.description }),
              ),
            }
          : {}),
        ...(params.prompts ? { prompts: params.prompts } : {}),
      },
    });
    return { success: isJsonObject(raw) && raw['success'] === true, raw };
  }

  /**
   * Creates a QR code and short link that opens a chat with a prefilled message (up to 2000 per number).
   *
   * @param phoneNumberId - Phone number id
   * @param params - Prefilled message and optional image format
   * @returns The link (`code`, `deepLinkUrl`, and `qrImageUrl` when an image was requested)
   * @throws {WhatsAppValidationError} When the id or the message is blank, or the message is over 140 characters
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async createQrLink(phoneNumberId: string, params: CreateQrLinkParams): Promise<WhatsAppQrLink> {
    requirePhoneId(phoneNumberId);
    if (!isNonEmptyString(params?.prefilledMessage)) {
      throw new WhatsAppValidationError('WhatsApp prefilledMessage is required');
    }
    checkMax(params.prefilledMessage, MAX_QR_MESSAGE, 'prefilledMessage');

    const raw = await this.requestJson(this.graphUrl(`${phoneNumberId}/message_qrdls`), {
      method: 'POST',
      body: {
        prefilled_message: params.prefilledMessage,
        ...(params.imageFormat ? { generate_qr_image: params.imageFormat } : {}),
      },
    });
    return toQrLink(raw);
  }

  /**
   * Lists the QR links of a number.
   *
   * @param phoneNumberId - Phone number id
   * @param params - `imageFormat` to ask Meta for the QR image (optional)
   * @returns The links
   * @throws {WhatsAppValidationError} When the id is blank or the image format is unknown
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async listQrLinks(phoneNumberId: string, params: ListQrLinksParams = {}): Promise<ListQrLinksResult> {
    requirePhoneId(phoneNumberId);
    if (params.imageFormat !== undefined && params.imageFormat !== 'SVG' && params.imageFormat !== 'PNG') {
      throw new WhatsAppValidationError('WhatsApp imageFormat must be SVG or PNG');
    }
    const raw = await this.requestJson(
      this.graphUrl(`${phoneNumberId}/message_qrdls`, { generate_qr_image: params.imageFormat }),
      { method: 'GET' },
    );
    const data = isJsonObject(raw) && isJsonArray(raw['data']) ? raw['data'] : [];
    return { links: data.map(toQrLink), raw };
  }

  /**
   * Changes the prefilled message of a QR link (the code does not change).
   *
   * @param phoneNumberId - Phone number id
   * @param code - QR link code
   * @param prefilledMessage - New message (up to 140 characters)
   * @returns The updated link
   * @throws {WhatsAppValidationError} When an argument is blank or the message is too long
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async updateQrLink(phoneNumberId: string, code: string, prefilledMessage: string): Promise<WhatsAppQrLink> {
    requirePhoneId(phoneNumberId);
    if (!isNonEmptyString(code)) throw new WhatsAppValidationError('WhatsApp QR code is required');
    if (!isNonEmptyString(prefilledMessage)) throw new WhatsAppValidationError('WhatsApp prefilledMessage is required');
    checkMax(prefilledMessage, MAX_QR_MESSAGE, 'prefilledMessage');

    const raw = await this.requestJson(this.graphUrl(`${phoneNumberId}/message_qrdls`), {
      method: 'POST',
      body: { code, prefilled_message: prefilledMessage },
    });
    return toQrLink(raw);
  }

  /**
   * Deletes a QR link.
   *
   * @param phoneNumberId - Phone number id
   * @param code - QR link code
   * @returns Whether Meta accepted the deletion
   * @throws {WhatsAppValidationError} When an argument is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async deleteQrLink(phoneNumberId: string, code: string): Promise<WhatsAppSuccessResult> {
    requirePhoneId(phoneNumberId);
    if (!isNonEmptyString(code)) throw new WhatsAppValidationError('WhatsApp QR code is required');
    const raw = await this.requestJson(this.graphUrl(`${phoneNumberId}/message_qrdls/${encodeURIComponent(code)}`), { method: 'DELETE' });
    return { success: isJsonObject(raw) && raw['success'] === true, raw };
  }
}
