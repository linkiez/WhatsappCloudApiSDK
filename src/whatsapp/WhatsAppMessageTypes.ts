import type { JsonValue } from './Json.js';
import type { WhatsAppInteractive } from './WhatsAppInteractiveTypes.js';

export type WhatsAppMessagingProduct = 'whatsapp';

export type WhatsAppSendMessageBase = {
  /** Recipient phone number (digits with country code), or the group id when `recipientType` is `group`. Send this or `recipient`. */
  to?: string;
  /** Business-scoped user id (BSUID) of a contact who hides the phone. Send this or `to`. */
  recipient?: string;
  /** Opaque text Meta echoes back in the delivery webhooks of this message (`biz_opaque_callback_data`). */
  bizOpaqueCallbackData?: string;
  messagingProduct?: WhatsAppMessagingProduct;
  recipientType?: 'individual' | 'group';
  replyToMessageId?: string;
};

export type WhatsAppTextMessageParams = WhatsAppSendMessageBase & {
  type: 'text';
  text: {
    body: string;
    preview_url?: boolean;
  };
};

export type WhatsAppTemplateMessageParams = WhatsAppSendMessageBase & {
  type: 'template';
  template: {
    name: string;
    language: { code: string };
    components?: JsonValue[];
  };
};

/**
 * Template message sent through the Marketing Messages API (`/marketing_messages`). The maximum price of the
 * template is set on the template itself (`optimization_spec`); `bidSpec` only scales it per message.
 */
export type WhatsAppMarketingMessageParams = Omit<WhatsAppTemplateMessageParams, 'type' | 'recipientType'> & {
  /** Multiplier over the template bid for this message. Must be greater than zero (Meta default: 1). */
  bidSpec?: { perMessageBidMultiplier: number };
  /** Shares message activity (delivery and read events) with Meta to improve optimisation. */
  messageActivitySharing?: boolean;
};

export type WhatsAppMediaRef = { id: string } | { link: string };

export type WhatsAppImageMessageParams = WhatsAppSendMessageBase & {
  type: 'image';
  image: WhatsAppMediaRef & { caption?: string };
};

export type WhatsAppVideoMessageParams = WhatsAppSendMessageBase & {
  type: 'video';
  video: WhatsAppMediaRef & { caption?: string };
};

export type WhatsAppAudioMessageParams = WhatsAppSendMessageBase & {
  type: 'audio';
  audio: WhatsAppMediaRef & { voice?: boolean };
};

export type WhatsAppDocumentMessageParams = WhatsAppSendMessageBase & {
  type: 'document';
  document: WhatsAppMediaRef & { caption?: string; filename?: string };
};

export type WhatsAppStickerMessageParams = WhatsAppSendMessageBase & {
  type: 'sticker';
  sticker: WhatsAppMediaRef;
};

export type WhatsAppLocationMessageParams = WhatsAppSendMessageBase & {
  type: 'location';
  location: {
    latitude: number;
    longitude: number;
    name?: string;
    address?: string;
  };
};

export type WhatsAppContactName = {
  formatted_name: string;
  first_name?: string;
  last_name?: string;
  middle_name?: string;
  suffix?: string;
  prefix?: string;
};

export type WhatsAppContactPhone = {
  phone: string;
  type?: string;
  wa_id?: string;
};

export type WhatsAppContact = {
  name: WhatsAppContactName;
  phones?: WhatsAppContactPhone[];
  emails?: Array<{ email: string; type?: string }>;
  urls?: Array<{ url: string; type?: string }>;
  org?: { company?: string; department?: string; title?: string };
};

export type WhatsAppContactsMessageParams = WhatsAppSendMessageBase & {
  type: 'contacts';
  contacts: WhatsAppContact[];
};

export type WhatsAppInteractiveMessageParams = WhatsAppSendMessageBase & {
  type: 'interactive';
  interactive: WhatsAppInteractive;
};

export type WhatsAppReactionMessageParams = WhatsAppSendMessageBase & {
  type: 'reaction';
  reaction: { message_id: string; emoji: string };
};

export type WhatsAppMarkAsReadParams = {
  type: 'mark_as_read';
  messagingProduct?: WhatsAppMessagingProduct;
  message_id: string;
  /** Also shows the typing indicator to the contact while the business prepares the answer. */
  typingIndicator?: { type: 'text' };
};

export type WhatsAppSendMessageParams =
  | WhatsAppTextMessageParams
  | WhatsAppTemplateMessageParams
  | WhatsAppImageMessageParams
  | WhatsAppVideoMessageParams
  | WhatsAppAudioMessageParams
  | WhatsAppDocumentMessageParams
  | WhatsAppStickerMessageParams
  | WhatsAppLocationMessageParams
  | WhatsAppContactsMessageParams
  | WhatsAppInteractiveMessageParams
  | WhatsAppReactionMessageParams
  | WhatsAppMarkAsReadParams;

export type WhatsAppSendMessageResult = {
  providerMessageId?: string;
  raw?: JsonValue;
};
