import type { JsonValue } from './Json.js';

declare const __whatsAppStringBrand: unique symbol;
type WhatsAppExtensibleString = string & { readonly [__whatsAppStringBrand]: never };

export type WhatsAppTemplateCategory = 'MARKETING' | 'UTILITY' | 'AUTHENTICATION';

export type WhatsAppTemplateStatus =
  | 'APPROVED'
  | 'PENDING'
  | 'REJECTED'
  | 'PAUSED'
  | 'DISABLED'
  | WhatsAppExtensibleString;

/**
 * Maximum price control of a marketing template. It replaces the former `bid_spec` on the template;
 * the send-time `bid_spec.per_message_bid_multiplier` of `/marketing_messages` is separate.
 */
export type WhatsAppTemplateOptimizationSpec = {
  /** Maximum price per message, in the account currency minor unit. */
  bid_amount: number;
  bid_strategy: 'LOWEST_COST_WITH_BID_CAP';
  /** Per-country multiplier over `bid_amount`, keyed by ISO country code. */
  bid_country_multiplier_overrides?: Record<string, number>;
};

/**
 * Template component. A `BUTTONS` component carries `buttons`, for example
 * `{ type: 'FLOW', text, flow_id | flow_name | flow_json, flow_action?, navigate_screen? }`.
 */
export type WhatsAppMessageTemplateComponent = {
  type: 'HEADER' | 'BODY' | 'FOOTER' | 'BUTTONS' | WhatsAppExtensibleString;
  format?: 'TEXT' | 'IMAGE' | 'VIDEO' | 'DOCUMENT' | WhatsAppExtensibleString;
  text?: string;
  example?: JsonValue;
  buttons?: JsonValue[];
  /** `AUTHENTICATION` body: appends the security recommendation. */
  add_security_recommendation?: boolean;
  /** `AUTHENTICATION` footer: code expiry in minutes (1-90). */
  code_expiration_minutes?: number;
  /** `CAROUSEL` cards. */
  cards?: JsonValue[];
  /** `LIMITED_TIME_OFFER` payload. */
  limited_time_offer?: JsonValue;
};

export type WhatsAppMessageTemplate = {
  id?: string;
  name: string;
  language: string;
  category?: WhatsAppTemplateCategory;
  status?: WhatsAppTemplateStatus;
  components: WhatsAppMessageTemplateComponent[];
};

export type ListMessageTemplatesParams = {
  wabaId: string;
  fields?: string[];
  limit?: number;
  name?: string;
  status?: string;
  /** Cursor returned in `paging.cursors.after` by the previous page. */
  after?: string;
};

export type CreateMessageTemplateBody = {
  name: string;
  language: string;
  category: WhatsAppTemplateCategory;
  components: WhatsAppMessageTemplateComponent[];
  /** Seconds Meta keeps trying to deliver a message before dropping it (`message_send_ttl_seconds`). */
  message_send_ttl_seconds?: number;
  /** Maximum price per message for marketing templates (Marketing Messages API). */
  optimization_spec?: WhatsAppTemplateOptimizationSpec;
  /** Opts the template out of Meta's automatic link click tracking. */
  cta_url_link_tracking_opted_out?: boolean;
};

export type CreateMessageTemplateResult = {
  id?: string;
  name?: string;
  status?: WhatsAppTemplateStatus;
  category?: WhatsAppTemplateCategory;
  language?: string;
  raw: JsonValue | undefined;
};

export type UpdateMessageTemplateBody = {
  category?: WhatsAppTemplateCategory;
  components?: WhatsAppMessageTemplateComponent[];
  message_send_ttl_seconds?: number;
  optimization_spec?: WhatsAppTemplateOptimizationSpec;
  cta_url_link_tracking_opted_out?: boolean;
};

export type DeleteMessageTemplateResult = {
  success: boolean;
  raw: JsonValue | undefined;
};

export type ListLibraryTemplatesParams = {
  /** Free-text search. */
  search?: string;
  topic?: string;
  usecase?: string;
  industry?: string;
  language?: string;
  name?: string;
  limit?: number;
  after?: string;
};

/** Template of Meta's library (pre-approved content). */
export type WhatsAppLibraryTemplate = {
  name?: string;
  language?: string;
  category?: string;
  topic?: string;
  usecase?: string;
  industry?: string[];
  /** Whole item as returned by Meta. */
  raw: JsonValue;
};

export type ListLibraryTemplatesResult = {
  templates: WhatsAppLibraryTemplate[];
  paging?: { cursors?: { before?: string; after?: string }; next?: string };
  raw: JsonValue | undefined;
};

export type CreateTemplateFromLibraryBody = {
  /** Name of the new template in the WABA. */
  name: string;
  language: string;
  category: WhatsAppTemplateCategory;
  /** Name of the library template to copy. */
  libraryTemplateName: string;
  /** Button customisations (`QUICK_REPLY`, `URL`, `PHONE_NUMBER`, `OTP`...). Sent as a JSON string, as in Meta's docs. */
  libraryTemplateButtonInputs?: JsonValue[];
  libraryTemplateBodyInputs?: {
    add_contact_number?: boolean;
    add_learn_more_link?: boolean;
    add_security_recommendation?: boolean;
    add_track_package_link?: boolean;
    code_expiration_minutes?: number;
  };
};

export type PreviewAuthenticationTemplatesParams = {
  wabaId: string;
  /** Locales such as `pt_BR`. Sent comma-separated in `language` (the docs also show `languages`). */
  languages: string[];
  addSecurityRecommendation?: boolean;
  /** 1-90. */
  codeExpirationMinutes?: number;
  /** For example `['OTP']`. */
  buttonTypes?: string[];
};

export type PreviewAuthenticationTemplatesResult = {
  previews: JsonValue[];
  raw: JsonValue | undefined;
};

/** Result of archiving or unarchiving templates. */
export type WhatsAppTemplateArchiveResult = {
  /** Ids that changed state. */
  changed: string[];
  /** Id to failure reason. */
  failed: Record<string, string>;
  raw: JsonValue | undefined;
};

export type UnpauseTemplateResult = {
  success: boolean;
  raw: JsonValue | undefined;
};
