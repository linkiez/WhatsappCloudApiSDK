import type { JsonObject } from '../whatsapp/Json.js';
import type {
  AccountAlertsValue,
  AccountReviewUpdateValue,
  AccountSettingsUpdateValue,
  AccountUpdateValue,
  BusinessCapabilityUpdateValue,
  CallsValue,
  FlowsValue,
  GroupWebhookValue,
  HistoryValue,
  MessageTemplateComponentsUpdateValue,
  MessageTemplateQualityUpdateValue,
  MessageTemplateStatusUpdateValue,
  MessagesChangeValue,
  PaymentConfigurationUpdateValue,
  PhoneNumberNameUpdateValue,
  PhoneNumberQualityUpdateValue,
  SecurityValue,
  SmbAppStateSyncValue,
  SmbMessageEchoesValue,
  TemplateCategoryUpdateValue,
  UserPreferencesValue,
} from './WhatsAppWebhookValues.js';

export * from './WhatsAppWebhookValues.js';
export * from './WhatsAppWebhookCommerceTypes.js';

/** Webhook `field` value for each typed change (see `contracts/webhook-fields.md`). */
export type WhatsAppWebhookFieldValueMap = {
  messages: MessagesChangeValue;
  message_template_status_update: MessageTemplateStatusUpdateValue;
  message_template_quality_update: MessageTemplateQualityUpdateValue;
  message_template_components_update: MessageTemplateComponentsUpdateValue;
  template_category_update: TemplateCategoryUpdateValue;
  phone_number_quality_update: PhoneNumberQualityUpdateValue;
  phone_number_name_update: PhoneNumberNameUpdateValue;
  account_update: AccountUpdateValue;
  account_alerts: AccountAlertsValue;
  account_review_update: AccountReviewUpdateValue;
  business_capability_update: BusinessCapabilityUpdateValue;
  account_settings_update: AccountSettingsUpdateValue;
  user_preferences: UserPreferencesValue;
  security: SecurityValue;
  flows: FlowsValue;
  history: HistoryValue;
  smb_app_state_sync: SmbAppStateSyncValue;
  smb_message_echoes: SmbMessageEchoesValue;
  group_lifecycle_update: GroupWebhookValue;
  group_participants_update: GroupWebhookValue;
  group_settings_update: GroupWebhookValue;
  group_status_update: GroupWebhookValue;
  calls: CallsValue;
  payment_configuration_update: PaymentConfigurationUpdateValue;
};

export type WhatsAppWebhookField = keyof WhatsAppWebhookFieldValueMap;

/** Fields the SDK has a typed value for. Anything else is surfaced with `known: false`. */
export const WHATSAPP_WEBHOOK_FIELDS: readonly WhatsAppWebhookField[] = [
  'messages',
  'message_template_status_update',
  'message_template_quality_update',
  'message_template_components_update',
  'template_category_update',
  'phone_number_quality_update',
  'phone_number_name_update',
  'account_update',
  'account_alerts',
  'account_review_update',
  'business_capability_update',
  'account_settings_update',
  'user_preferences',
  'security',
  'flows',
  'history',
  'smb_app_state_sync',
  'smb_message_echoes',
  'group_lifecycle_update',
  'group_participants_update',
  'group_settings_update',
  'group_status_update',
  'calls',
  'payment_configuration_update',
];

type ChangeBase = {
  /** `entry[].id` (the WABA id). */
  entryId: string;
  /** `entry[].time` when present (epoch seconds). */
  entryTime?: number;
};

/** A change whose `field` has a typed value, discriminated by `field`. */
export type KnownWhatsAppWebhookChange = {
  [F in WhatsAppWebhookField]: ChangeBase & {
    field: F;
    value: WhatsAppWebhookFieldValueMap[F];
    known: true;
  };
}[WhatsAppWebhookField];

/** A change for a field the SDK does not type yet (for example `automatic_events`, `partner_solutions`). */
export type UnknownWhatsAppWebhookChange = ChangeBase & {
  field: string;
  value: JsonObject;
  known: false;
};

export type ParsedWhatsAppWebhookChange =
  | KnownWhatsAppWebhookChange
  | UnknownWhatsAppWebhookChange;

export type ParsedWhatsAppWebhook = {
  object: string;
  /** Every change of every entry, in payload order. */
  changes: ParsedWhatsAppWebhookChange[];
  /** Entries or changes dropped for missing id/field/value, so callers can alert on them. */
  invalidChanges: number;
};
