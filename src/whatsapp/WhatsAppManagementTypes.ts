import type { JsonValue } from './Json.js';
import type { WhatsAppRequestFn } from './WhatsAppRequest.js';

export type WhatsAppManagementClientOptions = {
  accessToken: string;
  /** Graph API version (required), e.g. `WHATSAPP_GRAPH_API_DEFAULT_VERSION`. */
  apiVersion: string;
  baseUrl?: string;
  requestFn?: WhatsAppRequestFn;
};

export type ListPhoneNumbersParams = {
  wabaId: string;
  fields?: string[];
};

export type GetWabaFieldsParams = {
  wabaId: string;
  fields: string[];
};

export type MessageTemplateSummary = {
  id?: string;
  name?: string;
  category?: string;
  status?: string;
};

export type ListMessageTemplatesResult = {
  templates: MessageTemplateSummary[];
  paging?: {
    cursors?: { before?: string; after?: string };
    next?: string;
    /** True when Meta sends `paging.next`, that is, there is another page. */
    hasNext: boolean;
  };
  raw: JsonValue | undefined;
};

export type PhoneNumberSummary = {
  id?: string;
  displayPhoneNumber?: string;
  verifiedName?: string;
  status?: string;
};

export type ListPhoneNumbersResult = {
  phoneNumbers: PhoneNumberSummary[];
  raw: JsonValue | undefined;
};

export type GetWabaFieldsResult = {
  raw: JsonValue | undefined;
};

export type SubscribeAppParams = {
  wabaId: string;
  /** Callback URL that overrides the app-level one for this WABA (requires `verifyToken`). */
  overrideCallbackUri?: string;
  /** Verify token Meta sends to the override callback URL (requires `overrideCallbackUri`). */
  verifyToken?: string;
};

export type SubscribeAppResult = {
  success: boolean;
  raw: JsonValue | undefined;
};

export type ListSubscribedAppsParams = {
  wabaId: string;
};

export type SubscribedApp = {
  id?: string;
  name?: string;
  link?: string;
  overrideCallbackUri?: string;
};

export type ListSubscribedAppsResult = {
  apps: SubscribedApp[];
  raw: JsonValue | undefined;
};

export type GetHealthStatusParams = {
  /** WABA, phone number or template id. */
  nodeId: string;
};

export type HealthStatusError = {
  code?: number | string;
  description?: string;
  possibleSolution?: string;
};

export type HealthStatusEntity = {
  entityType?: string;
  id?: string;
  /** `AVAILABLE`, `LIMITED` or `BLOCKED`. */
  canSendMessage?: string;
  errors: HealthStatusError[];
  additionalInfo: string[];
};

export type GetHealthStatusResult = {
  /** Overall `can_send_message` of the queried node. */
  canSendMessage?: string;
  entities: HealthStatusEntity[];
  raw: JsonValue | undefined;
};

export type GetPhoneNumberStateParams = {
  phoneNumberId: string;
};

export type PhoneNumberState = {
  id?: string;
  displayPhoneNumber?: string;
  status?: string;
  qualityRating?: string;
  /** Messaging limit tier, for example `TIER_250`. */
  messagingLimitTier?: string;
  /** Throughput level, for example `STANDARD` or `HIGH`. */
  throughputLevel?: string;
  verifiedName?: string;
  nameStatus?: string;
  raw: JsonValue | undefined;
};

/** The Meta app that issued the access token (`GET /app`). */
export type GetAppResult = {
  /** App id, when Meta sends it. */
  id?: string;
  name?: string;
  raw: JsonValue | undefined;
};
