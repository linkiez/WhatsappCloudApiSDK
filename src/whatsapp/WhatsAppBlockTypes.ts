import type { JsonValue } from './Json.js';

/** User to block or unblock: a phone number (`+` and country code) or a business-scoped user id. */
export type WhatsAppBlockTarget = { phone: string } | { bsuid: string };

/** A user whose block state changed. */
export type WhatsAppBlockedUser = {
  /** Value that was sent. */
  input?: string;
  /** Resolved WhatsApp id (phone). */
  waId?: string;
  /** Business-scoped user id. */
  userId?: string;
};

/** Why one user could not be blocked or unblocked. */
export type WhatsAppBlockFailureError = {
  code?: number | string;
  message?: string;
  details?: string;
};

/** A user that Meta refused to block or unblock. */
export type WhatsAppBlockFailure = {
  input?: string;
  errors: WhatsAppBlockFailureError[];
};

/** Per-user outcome of a block or unblock call (also returned when Meta answers a partial failure). */
export type WhatsAppBlockResult = {
  changed: WhatsAppBlockedUser[];
  failed: WhatsAppBlockFailure[];
  raw: JsonValue | undefined;
};

export type ListBlockedUsersParams = {
  /** Page size. */
  limit?: number;
  after?: string;
  before?: string;
};

export type ListBlockedUsersResult = {
  users: Array<{ waId?: string; userId?: string }>;
  /** Cursors of the neighbour pages; `hasNext` is true when Meta sends `paging.next`. */
  paging?: { after?: string; before?: string; hasNext: boolean };
  raw: JsonValue | undefined;
};
