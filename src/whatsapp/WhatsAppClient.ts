import type { JsonValue } from './Json.js';
import { isJsonArray, isJsonObject, type JsonObject } from './Json.js';
import { WhatsAppApiError, WhatsAppValidationError } from './WhatsAppErrors.js';
import type {
  WhatsAppMarketingMessageParams,
  WhatsAppMessagingProduct,
  WhatsAppSendMessageBase,
  WhatsAppSendMessageParams,
  WhatsAppSendMessageResult,
} from './WhatsAppMessageTypes.js';
import { WhatsAppPhoneBase, type WhatsAppPhoneClientOptions } from './WhatsAppPhoneBase.js';
import { assertValidCommerceInteractive } from './WhatsAppCommerceValidation.js';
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

    return this.post('messages', this.buildSendMessageBody(params, messagingProduct));
  }

  /**
   * Sends a template message through the Marketing Messages API (`/marketing_messages`).
   * A BSUID `recipient` is refused by Meta (error 131062) for templates with a maximum price.
   *
   * @param params - Recipient, template and optional send-time bid multiplier
   * @returns The raw API response plus `providerMessageId` when available
   * @throws {WhatsAppValidationError} When the recipient is missing or the multiplier is not positive
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async sendMarketingMessage(params: WhatsAppMarketingMessageParams): Promise<WhatsAppSendMessageResult> {
    const multiplier = params?.bidSpec?.perMessageBidMultiplier;
    if (params?.bidSpec && !(typeof multiplier === 'number' && multiplier > 0)) {
      throw new WhatsAppValidationError('WhatsApp perMessageBidMultiplier must be greater than zero');
    }

    const { bidSpec, messageActivitySharing, ...template } = params;
    const body = this.buildSendMessageBody(
      { ...template, type: 'template', recipientType: 'individual' },
      template.messagingProduct ?? 'whatsapp',
    );

    return this.post('marketing_messages', {
      ...body,
      ...(bidSpec ? { bid_spec: { per_message_bid_multiplier: bidSpec.perMessageBidMultiplier } } : {}),
      ...(messageActivitySharing === undefined ? {} : { message_activity_sharing: messageActivitySharing }),
    });
  }

  private async post(edge: string, body: JsonObject): Promise<WhatsAppSendMessageResult> {
    const raw = await this.requestJson(this.phoneUrl(edge), { method: 'POST', body });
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
  ): JsonObject {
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

    if (
      params.type === 'interactive' &&
      (params.interactive.type === 'order_details' || params.interactive.type === 'order_status')
    ) {
      assertValidCommerceInteractive(params.interactive);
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
