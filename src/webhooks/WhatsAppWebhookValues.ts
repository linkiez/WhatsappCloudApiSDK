import type { JsonObject, JsonValue } from '../whatsapp/Json.js';
import type { WhatsAppInboundOrder, WhatsAppPaymentStatusPayload } from './WhatsAppWebhookCommerceTypes.js';

/** Open string union: documented values autocomplete, new Meta values still type-check. */
declare const __openStringBrand: unique symbol;
export type OpenString = string & { readonly [__openStringBrand]: never };

/** Number or numeric string (Meta sends ids and codes both ways). */
export type NumericLike = number | string;

export type WhatsAppWebhookMetadata = {
  display_phone_number?: string;
  phone_number_id?: string;
};

export type WhatsAppWebhookContact = {
  profile?: { name?: string; username?: string };
  wa_id?: string;
  user_id?: string;
  parent_user_id?: string;
};

export type WhatsAppWebhookError = {
  code?: number;
  title?: string;
  message?: string;
  error_data?: JsonObject;
};

/** Inbound message. Type-specific payloads live under the key named by `type`. */
export type WhatsAppInboundMessage = {
  id: string;
  /** Sender phone (absent when only a BSUID is sent). */
  from?: string;
  from_user_id?: string;
  from_parent_user_id?: string;
  timestamp?: string;
  type:
    | 'text' | 'image' | 'video' | 'audio' | 'document' | 'sticker' | 'location' | 'contacts'
    | 'reaction' | 'button' | 'interactive' | 'order' | 'system' | 'edit' | 'revoke'
    | 'unsupported' | OpenString;
  context?: { id?: string; from?: string; forwarded?: boolean; frequently_forwarded?: boolean };
  referral?: JsonObject;
  group_id?: string;
  text?: { body?: string };
  image?: JsonObject;
  video?: JsonObject;
  audio?: JsonObject;
  document?: JsonObject;
  sticker?: JsonObject;
  location?: JsonObject;
  contacts?: JsonValue[];
  reaction?: { message_id?: string; emoji?: string };
  button?: { payload?: string; text?: string };
  interactive?: JsonObject;
  order?: WhatsAppInboundOrder;
  system?: JsonObject;
  edit?: JsonObject;
  revoke?: JsonObject;
  unsupported?: { type?: string };
  errors?: WhatsAppWebhookError[];
};

export type WhatsAppMessageStatus = {
  id: string;
  /** `payment` for payment notifications (then `captured` or `pending`), otherwise the message status. */
  type?: 'payment' | OpenString;
  status: 'sent' | 'delivered' | 'read' | 'failed' | 'played' | 'captured' | 'pending' | OpenString;
  /** Present when `type` is `payment`. */
  payment?: WhatsAppPaymentStatusPayload;
  timestamp?: string;
  recipient_id?: string;
  recipient_user_id?: string;
  recipient_parent_user_id?: string;
  biz_opaque_callback_data?: string;
  conversation?: JsonObject;
  pricing?: {
    billable?: boolean;
    pricing_model?: string;
    type?: 'regular' | 'free_customer_service' | 'free_entry_point' | OpenString;
    category?: string;
  };
  errors?: WhatsAppWebhookError[];
};

export type MessagesChangeValue = {
  messaging_product?: 'whatsapp';
  metadata?: WhatsAppWebhookMetadata;
  contacts?: WhatsAppWebhookContact[];
  messages?: WhatsAppInboundMessage[];
  statuses?: WhatsAppMessageStatus[];
  errors?: WhatsAppWebhookError[];
};

export type MessageTemplateStatusUpdateValue = {
  event: 'APPROVED' | 'REJECTED' | 'PENDING' | 'PAUSED' | 'DISABLED' | 'FLAGGED' | 'IN_APPEAL'
    | 'LOCKED' | 'REINSTATED' | 'ARCHIVED' | 'UNARCHIVED' | 'DELETED' | 'PENDING_DELETION'
    | 'LIMIT_EXCEEDED' | OpenString;
  message_template_id?: NumericLike;
  message_template_name?: string;
  message_template_language?: string;
  reason?: string;
  rejection_info?: JsonObject;
  disable_info?: JsonObject;
};

export type MessageTemplateQualityUpdateValue = {
  message_template_id?: NumericLike;
  message_template_name?: string;
  message_template_language?: string;
  previous_quality_score?: 'GREEN' | 'YELLOW' | 'RED' | 'UNKNOWN' | OpenString;
  new_quality_score?: 'GREEN' | 'YELLOW' | 'RED' | 'UNKNOWN' | OpenString;
};

export type MessageTemplateComponentsUpdateValue = {
  message_template_id?: NumericLike;
  message_template_name?: string;
  message_template_language?: string;
  message_template_element?: string;
  message_template_title?: string;
  message_template_footer?: string;
  message_template_buttons?: JsonValue[];
};

export type TemplateCategoryUpdateValue = {
  message_template_id?: NumericLike;
  message_template_name?: string;
  message_template_language?: string;
  correct_category?: string;
  category_update_timestamp?: NumericLike;
  previous_category?: string;
  new_category?: string;
};

export type PhoneNumberQualityUpdateValue = {
  display_phone_number?: string;
  event?: string;
  current_limit?: string;
  old_limit?: string;
  max_daily_conversation_per_phone?: number;
};

export type PhoneNumberNameUpdateValue = {
  display_phone_number?: string;
  decision?: 'APPROVED' | 'DEFERRED' | 'PENDING' | 'REJECTED' | OpenString;
  requested_verified_name?: string;
  rejection_reason?: string;
};

/** Account-level notice; the shape depends on `event`. */
export type AccountUpdateValue = {
  event?: string;
  phone_number?: string;
  violation_info?: JsonObject;
  restriction_info?: JsonValue[];
  ban_info?: JsonObject;
  partner_app_id?: string;
  waba_info?: JsonObject;
  pricing_tier_info?: JsonObject;
};

export type AccountAlertsValue = JsonObject & { entity_type?: string; entity_id?: string };
export type AccountReviewUpdateValue = { decision?: string };
export type BusinessCapabilityUpdateValue = {
  max_daily_conversation_per_phone?: number;
  max_phone_numbers_per_business?: number;
};
export type AccountSettingsUpdateValue = JsonObject & { phone_number_settings?: JsonObject };

export type UserPreferencesValue = {
  messaging_product?: 'whatsapp';
  metadata?: WhatsAppWebhookMetadata;
  contacts?: WhatsAppWebhookContact[];
  user_preferences?: Array<{
    wa_id?: string;
    user_id?: string;
    detail?: string;
    category?: string;
    value?: 'stop' | 'resume' | OpenString;
    timestamp?: NumericLike;
  }>;
};

export type SecurityValue = {
  display_phone_number?: string;
  event?: 'PIN_CHANGED' | 'PIN_RESET_REQUEST' | 'PIN_REQUEST_SUCCESS' | OpenString;
  requester?: string;
};

export type FlowsValue = {
  event?: string;
  message?: string;
  flow_id?: string;
  old_status?: string;
  new_status?: string;
  p90_latency?: number;
  p50_latency?: number;
  error_rate?: number;
  threshold?: number;
  availability?: number;
  alert_state?: string;
};

/** History import / sync payloads share one open shape; `import` handlers must not trigger side effects. */
export type HistoryValue = JsonObject;
export type SmbAppStateSyncValue = JsonObject;
export type SmbMessageEchoesValue = {
  messaging_product?: 'whatsapp';
  metadata?: WhatsAppWebhookMetadata;
  message_echoes?: WhatsAppInboundMessage[];
};

export type GroupWebhookValue = {
  messaging_product?: 'whatsapp';
  metadata?: WhatsAppWebhookMetadata;
  groups?: JsonObject[];
};

export type CallsValue = {
  messaging_product?: 'whatsapp';
  metadata?: WhatsAppWebhookMetadata;
  contacts?: WhatsAppWebhookContact[];
  calls?: JsonObject[];
  statuses?: JsonObject[];
  errors?: WhatsAppWebhookError[];
};

export type PaymentConfigurationUpdateValue = {
  configuration_name?: string;
  provider_name?: string;
  provider_mid?: string;
  status?: string;
  created_timestamp?: NumericLike;
  updated_timestamp?: NumericLike;
};
