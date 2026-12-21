import type { JsonObject, JsonValue } from './Json.js';

export type WhatsAppFlowCategory =
  | 'SIGN_UP'
  | 'SIGN_IN'
  | 'APPOINTMENT_BOOKING'
  | 'LEAD_GENERATION'
  | 'CONTACT_US'
  | 'CUSTOMER_SUPPORT'
  | 'SURVEY'
  | 'OTHER';

export type WhatsAppFlowStatus = 'DRAFT' | 'PUBLISHED' | 'DEPRECATED' | 'BLOCKED' | 'THROTTLED';

/** Flow JSON as an object or an already serialised string. */
export type WhatsAppFlowJson = JsonObject | string;

export type CreateFlowBody = {
  /** Unique within the WABA. */
  name: string;
  categories: WhatsAppFlowCategory[];
  /** Flow JSON uploaded together with the creation. */
  flowJson?: WhatsAppFlowJson;
  /** Publishes right after creation (requires `flowJson`). */
  publish?: boolean;
  /** Copies an existing flow. */
  cloneFlowId?: string;
  endpointUri?: string;
};

export type UpdateFlowBody = {
  name?: string;
  categories?: WhatsAppFlowCategory[];
  endpointUri?: string;
  applicationId?: string;
};

export type CreateFlowResult = {
  id?: string;
  success: boolean;
  validationErrors: JsonValue[];
  raw: JsonValue | undefined;
};

export type UploadFlowAssetsResult = {
  success: boolean;
  validationErrors: JsonValue[];
  raw: JsonValue | undefined;
};

/** Result of update, publish, deprecate and delete. */
export type FlowActionResult = {
  success: boolean;
  raw: JsonValue | undefined;
};

export type WhatsAppFlowSummary = {
  id?: string;
  name?: string;
  status?: WhatsAppFlowStatus | string;
  categories: string[];
  validationErrors: JsonValue[];
  /** Whole item as returned by Meta (extra fields requested with `fields`). */
  raw: JsonValue;
};

export type ListFlowsParams = {
  limit?: number;
  after?: string;
};

export type ListFlowsResult = {
  flows: WhatsAppFlowSummary[];
  paging?: { cursors?: { before?: string; after?: string }; next?: string };
  raw: JsonValue | undefined;
};
