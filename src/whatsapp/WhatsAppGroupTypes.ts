import type { JsonValue } from './Json.js';

export type WhatsAppGroupJoinApprovalMode = 'approval_required' | 'auto_approve';

export type CreateGroupParams = {
  /** Up to 128 characters. */
  subject: string;
  /** Up to 2048 characters. */
  description?: string;
  joinApprovalMode?: WhatsAppGroupJoinApprovalMode;
};

/** Meta answers asynchronously: the group id arrives in the `group_lifecycle_update` webhook. */
export type CreateGroupResult = {
  requestId?: string;
  raw: JsonValue | undefined;
};

export type ListGroupsParams = {
  /** 1 to 1024 (Meta default 25). */
  limit?: number;
  after?: string;
  before?: string;
};

export type WhatsAppGroupSummary = {
  id: string;
  subject?: string;
  createdAt?: string;
};

/** Cursors of the neighbour pages; `hasNext` is true when Meta sends `paging.next`. */
export type WhatsAppGroupPaging = { after?: string; before?: string; hasNext: boolean };

export type ListGroupsResult = {
  groups: WhatsAppGroupSummary[];
  paging?: WhatsAppGroupPaging;
  raw: JsonValue | undefined;
};

/** Participant identity: `waId` when the phone is visible, always `userId` (BSUID) when Meta sends it. */
export type WhatsAppGroupParticipant = {
  waId?: string;
  userId?: string;
  parentUserId?: string;
  username?: string;
};

export type WhatsAppGroup = {
  id?: string;
  subject?: string;
  description?: string;
  suspended?: boolean;
  creationTimestamp?: string;
  totalParticipantCount?: number;
  joinApprovalMode?: WhatsAppGroupJoinApprovalMode | string;
  participants: WhatsAppGroupParticipant[];
  raw: JsonValue | undefined;
};

export type UpdateGroupParams = {
  subject?: string;
  description?: string;
};

export type GroupActionResult = {
  success: boolean;
  raw: JsonValue | undefined;
};

export type GroupInviteLinkResult = {
  inviteLink?: string;
  raw: JsonValue | undefined;
};

export type WhatsAppGroupJoinRequest = WhatsAppGroupParticipant & {
  id: string;
  createdAt?: string;
};

export type ListJoinRequestsResult = {
  requests: WhatsAppGroupJoinRequest[];
  paging?: WhatsAppGroupPaging;
  raw: JsonValue | undefined;
};

export type JoinRequestsResult = {
  /** Ids approved (or rejected, depending on the call). */
  succeeded: string[];
  /** Entries Meta could not process, as returned. */
  failed: JsonValue[];
  raw: JsonValue | undefined;
};

/** Participant to remove: phone number (`user`) or business-scoped user id (`user_id`). */
export type WhatsAppGroupParticipantTarget = { phone: string } | { bsuid: string };
