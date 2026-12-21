import type { JsonValue } from './Json.js';
import { isJsonArray, isJsonObject } from './Json.js';
import { WhatsAppApiError, WhatsAppValidationError } from './WhatsAppErrors.js';
import type {
  WhatsAppMessagingProduct,
  WhatsAppSendMessageBase,
  WhatsAppSendMessageParams,
  WhatsAppSendMessageResult,
} from './WhatsAppMessageTypes.js';
import { WhatsAppPhoneBase, type WhatsAppPhoneClientOptions } from './WhatsAppPhoneBase.js';
import { isNonEmptyString } from './whatsAppUtils.js';

export type WhatsAppClientOptions = WhatsAppPhoneClientOptions;

export class WhatsAppClient extends WhatsAppPhoneBase {
  /**
   * Sends a message (or message-related command) through the WhatsApp `/messages` endpoint.
   *
   * @param params - Message parameters
   * @returns The raw API response plus `providerMessageId` when available
   * @throws {WhatsAppValidationError} When required fields are missing
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async sendMessage(params: WhatsAppSendMessageParams): Promise<WhatsAppSendMessageResult> {
    const messagingProduct: WhatsAppMessagingProduct =
      (params as WhatsAppSendMessageBase).messagingProduct ?? 'whatsapp';

    const raw = await this.requestJson(this.phoneUrl('messages'), {
      method: 'POST',
      body: this.buildSendMessageBody(params, messagingProduct),
    });

    return { providerMessageId: extractProviderMessageId(raw), raw };
  }

  /**
   * Sends a plain text message.
   *
   * @param params - Text message parameters
   * @returns Provider message id plus raw API response
   * @throws {WhatsAppValidationError} When required fields are missing
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async sendTextMessage(params: {
    to: string;
    text: string;
    messagingProduct?: WhatsAppMessagingProduct;
  }): Promise<{ providerMessageId: string; raw?: JsonValue }> {
    if (!isNonEmptyString(params?.to)) {
      throw new WhatsAppValidationError('WhatsApp to is required');
    }
    if (!isNonEmptyString(params?.text)) {
      throw new WhatsAppValidationError('WhatsApp text is required');
    }

    const result = await this.sendMessage({
      type: 'text',
      to: params.to,
      messagingProduct: params.messagingProduct,
      text: { body: params.text },
    });

    if (!isNonEmptyString(result.providerMessageId)) {
      throw new WhatsAppApiError('WhatsApp API response missing messages[0].id', {
        raw: result.raw,
        responseBody: result.raw,
      });
    }

    return { providerMessageId: result.providerMessageId, raw: result.raw };
  }

  /**
   * Sends a template message.
   *
   * @param params - Template message parameters
   * @returns Provider message id plus raw API response
   * @throws {WhatsAppValidationError} When required fields are missing
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async sendTemplateMessage(params: {
    to: string;
    templateName: string;
    languageCode: string;
    components?: JsonValue[];
    messagingProduct?: WhatsAppMessagingProduct;
  }): Promise<{ providerMessageId: string; raw?: JsonValue }> {
    if (!isNonEmptyString(params?.to)) {
      throw new WhatsAppValidationError('WhatsApp to is required');
    }
    if (!isNonEmptyString(params?.templateName)) {
      throw new WhatsAppValidationError('WhatsApp templateName is required');
    }
    if (!isNonEmptyString(params?.languageCode)) {
      throw new WhatsAppValidationError('WhatsApp languageCode is required');
    }

    const result = await this.sendMessage({
      type: 'template',
      to: params.to,
      messagingProduct: params.messagingProduct,
      template: {
        name: params.templateName,
        language: { code: params.languageCode },
        ...(Array.isArray(params.components) && params.components.length > 0
          ? { components: params.components }
          : {}),
      },
    });

    if (!isNonEmptyString(result.providerMessageId)) {
      throw new WhatsAppApiError('WhatsApp API response missing messages[0].id', {
        raw: result.raw,
        responseBody: result.raw,
      });
    }

    return { providerMessageId: result.providerMessageId, raw: result.raw };
  }

  /**
   * Marks an inbound message as read.
   *
   * @param messageId - Id (`wamid...`) of the inbound message
   * @returns The raw API response
   * @throws {WhatsAppValidationError} When `messageId` is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async markRead(messageId: string): Promise<WhatsAppSendMessageResult> {
    return this.sendMessage({ type: 'mark_as_read', message_id: messageId });
  }

  /**
   * Marks an inbound message as read and shows the typing indicator to the contact. The indicator disappears
   * after 25 seconds or when the business replies.
   *
   * @param messageId - Id (`wamid...`) of the inbound message
   * @returns The raw API response
   * @throws {WhatsAppValidationError} When `messageId` is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async typingIndicator(messageId: string): Promise<WhatsAppSendMessageResult> {
    return this.sendMessage({
      type: 'mark_as_read',
      message_id: messageId,
      typingIndicator: { type: 'text' },
    });
  }

  private buildSendMessageBody(
    params: WhatsAppSendMessageParams,
    messagingProduct: WhatsAppMessagingProduct,
  ): JsonValue {
    if (params.type === 'mark_as_read') {
      if (!isNonEmptyString(params.message_id)) {
        throw new WhatsAppValidationError('WhatsApp message_id is required');
      }

      return {
        messaging_product: messagingProduct,
        status: 'read',
        message_id: params.message_id,
        ...(params.typingIndicator ? { typing_indicator: params.typingIndicator } : {}),
      };
    }

    if (!isNonEmptyString(params?.to) && !isNonEmptyString(params?.recipient)) {
      throw new WhatsAppValidationError('WhatsApp to or recipient is required');
    }

    const base: Record<string, JsonValue> = {
      messaging_product: messagingProduct,
      ...(isNonEmptyString(params.to) ? { to: params.to } : { recipient: params.recipient as string }),
      type: params.type,
    };

    if (isNonEmptyString(params.bizOpaqueCallbackData)) {
      base.biz_opaque_callback_data = params.bizOpaqueCallbackData;
    }

    if (isNonEmptyString(params.recipientType)) {
      base.recipient_type = params.recipientType;
    }

    if (isNonEmptyString(params.replyToMessageId)) {
      base.context = { message_id: params.replyToMessageId };
    }

    base[params.type] = (params as never)[params.type] as JsonValue;
    return base;
  }
}

function extractProviderMessageId(raw: JsonValue | undefined): string | undefined {
  if (!isJsonObject(raw)) return undefined;

  const messages = raw['messages'];
  if (!isJsonArray(messages)) return undefined;

  const first = messages[0];
  if (!isJsonObject(first)) return undefined;

  const id = first['id'];
  return typeof id === 'string' && id.length > 0 ? id : undefined;
}
