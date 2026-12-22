import { isJsonArray, isJsonObject, type JsonObject, type JsonValue } from './Json.js';
import { WhatsAppValidationError } from './WhatsAppErrors.js';
import type {
  CreateGroupParams,
  CreateGroupResult,
  GroupActionResult,
  GroupInviteLinkResult,
  JoinRequestsResult,
  ListGroupsParams,
  ListGroupsResult,
  ListJoinRequestsResult,
  UpdateGroupParams,
  WhatsAppGroup,
  WhatsAppGroupPaging,
  WhatsAppGroupParticipant,
  WhatsAppGroupParticipantTarget,
} from './WhatsAppGroupTypes.js';
import { WhatsAppPhoneBase } from './WhatsAppPhoneBase.js';
import { isNonEmptyString } from './whatsAppUtils.js';

export type * from './WhatsAppGroupTypes.js';

const MAX_SUBJECT = 128;
const MAX_DESCRIPTION = 2048;
const MAX_REMOVED_PARTICIPANTS = 8;
const GROUP_FIELDS = [
  'subject',
  'description',
  'suspended',
  'creation_timestamp',
  'participants',
  'total_participant_count',
  'join_approval_mode',
];

function str(value: JsonValue | undefined): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function participantOf(entry: JsonObject): WhatsAppGroupParticipant {
  return {
    ...(str(entry['wa_id']) ? { waId: str(entry['wa_id']) } : {}),
    ...(str(entry['user_id']) ? { userId: str(entry['user_id']) } : {}),
    ...(str(entry['parent_user_id']) ? { parentUserId: str(entry['parent_user_id']) } : {}),
    ...(str(entry['username']) ? { username: str(entry['username']) } : {}),
  };
}

function pagingOf(raw: JsonValue | undefined): WhatsAppGroupPaging | undefined {
  const paging = isJsonObject(raw) ? raw['paging'] : undefined;
  const cursors = isJsonObject(paging) ? paging['cursors'] : undefined;
  const after = isJsonObject(cursors) ? str(cursors['after']) : undefined;
  const before = isJsonObject(cursors) ? str(cursors['before']) : undefined;
  const hasNext = isJsonObject(paging) && str(paging['next']) !== undefined;
  return after || before || hasNext ? { ...(after ? { after } : {}), ...(before ? { before } : {}), hasNext } : undefined;
}

function requireGroupId(groupId: string): void {
  if (!isNonEmptyString(groupId)) throw new WhatsAppValidationError('WhatsApp groupId is required');
}

/**
 * WhatsApp Groups API of a business phone number: lifecycle, invite link, join requests and participants.
 * Paths are fixed by Meta (`/<PHONE_ID>/groups` and `/<GROUP_ID>/...`). To message a group use
 * `WhatsAppClient.sendMessage` with `recipientType: 'group'` and `to: <groupId>`.
 *
 * @example
 * ```typescript
 * const groups = new WhatsAppGroupsClient({ accessToken, apiVersion, phoneNumberId });
 * await groups.createGroup({ subject: 'Clientes', joinApprovalMode: 'approval_required' });
 * ```
 */
export default class WhatsAppGroupsClient extends WhatsAppPhoneBase {
  /**
   * Creates a group. Meta answers with a request id; the group id arrives in the `group_lifecycle_update` webhook.
   *
   * @param params - Subject, description and join approval mode
   * @returns The request id
   * @throws {WhatsAppValidationError} When the subject is blank or a text is too long
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async createGroup(params: CreateGroupParams): Promise<CreateGroupResult> {
    if (!isNonEmptyString(params?.subject) || params.subject.length > MAX_SUBJECT) {
      throw new WhatsAppValidationError(`WhatsApp group subject is required (up to ${MAX_SUBJECT} characters)`);
    }
    if (params.description !== undefined && params.description.length > MAX_DESCRIPTION) {
      throw new WhatsAppValidationError(`WhatsApp group description accepts up to ${MAX_DESCRIPTION} characters`);
    }

    const raw = await this.requestJson(this.phoneUrl('groups'), {
      method: 'POST',
      body: {
        messaging_product: 'whatsapp',
        subject: params.subject,
        ...(params.description === undefined ? {} : { description: params.description }),
        ...(params.joinApprovalMode ? { join_approval_mode: params.joinApprovalMode } : {}),
      },
    });
    return { requestId: isJsonObject(raw) ? str(raw['request_id']) : undefined, raw };
  }

  /**
   * Lists the active groups of the phone number.
   *
   * @param params - Page size and cursors (optional)
   * @returns Group summaries (the list is under `data.groups`) and paging
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async listGroups(params: ListGroupsParams = {}): Promise<ListGroupsResult> {
    const raw = await this.requestJson(
      this.phoneUrl('groups', {
        limit: params.limit === undefined ? undefined : String(params.limit),
        after: params.after,
        before: params.before,
      }),
      { method: 'GET' },
    );
    const data = isJsonObject(raw) ? raw['data'] : undefined;
    const groups = isJsonObject(data) && isJsonArray(data['groups']) ? data['groups'] : [];

    return {
      groups: groups.filter(isJsonObject).flatMap((entry) => {
        const id = str(entry['id']);
        return id
          ? [{ id, ...(str(entry['subject']) ? { subject: str(entry['subject']) } : {}), ...(str(entry['created_at']) ? { createdAt: str(entry['created_at']) } : {}) }]
          : [];
      }),
      paging: pagingOf(raw),
      raw,
    };
  }

  /**
   * Reads a group with its participants.
   *
   * @param groupId - Group id
   * @param fields - Fields to read (defaults to subject, description, suspended, creation timestamp, participants, count and join mode)
   * @returns The group
   * @throws {WhatsAppValidationError} When the id is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async getGroup(groupId: string, fields: string[] = GROUP_FIELDS): Promise<WhatsAppGroup> {
    requireGroupId(groupId);
    const raw = await this.requestJson(this.graphUrl(encodeURIComponent(groupId), { fields: fields.join(',') }), { method: 'GET' });
    const entry = isJsonObject(raw) ? raw : {};
    const participants = isJsonArray(entry['participants']) ? entry['participants'] : [];

    return {
      id: str(entry['id']),
      subject: str(entry['subject']),
      description: str(entry['description']),
      suspended: typeof entry['suspended'] === 'boolean' ? entry['suspended'] : undefined,
      creationTimestamp: str(entry['creation_timestamp']),
      totalParticipantCount:
        typeof entry['total_participant_count'] === 'number' ? entry['total_participant_count'] : undefined,
      joinApprovalMode: str(entry['join_approval_mode']),
      participants: participants.filter(isJsonObject).map(participantOf),
      raw,
    };
  }

  /**
   * Updates the subject and/or description of a group (the profile picture is not supported by this client).
   *
   * @param groupId - Group id
   * @param params - Fields to change
   * @returns Whether Meta accepted the update
   * @throws {WhatsAppValidationError} When the id is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async updateGroup(groupId: string, params: UpdateGroupParams): Promise<GroupActionResult> {
    requireGroupId(groupId);
    const raw = await this.requestJson(this.graphUrl(encodeURIComponent(groupId)), {
      method: 'POST',
      body: {
        messaging_product: 'whatsapp',
        ...(params?.subject === undefined ? {} : { subject: params.subject }),
        ...(params?.description === undefined ? {} : { description: params.description }),
      },
    });
    return { success: isJsonObject(raw) && raw['success'] === true, raw };
  }

  /**
   * Deletes a group (removes every participant).
   *
   * @param groupId - Group id
   * @returns Whether Meta accepted the request
   * @throws {WhatsAppValidationError} When the id is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async deleteGroup(groupId: string): Promise<GroupActionResult> {
    requireGroupId(groupId);
    const raw = await this.requestJson(this.graphUrl(encodeURIComponent(groupId)), { method: 'DELETE' });
    return { success: isJsonObject(raw) && raw['success'] === true, raw };
  }

  /**
   * Reads the current invite link of a group.
   *
   * @param groupId - Group id
   * @returns The invite link
   * @throws {WhatsAppValidationError} When the id is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async getInviteLink(groupId: string): Promise<GroupInviteLinkResult> {
    requireGroupId(groupId);
    const raw = await this.requestJson(this.graphUrl(`${encodeURIComponent(groupId)}/invite_link`), { method: 'GET' });
    return { inviteLink: isJsonObject(raw) ? str(raw['invite_link']) : undefined, raw };
  }

  /**
   * Revokes the current invite link and creates a new one.
   *
   * @param groupId - Group id
   * @returns The new invite link
   * @throws {WhatsAppValidationError} When the id is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async resetInviteLink(groupId: string): Promise<GroupInviteLinkResult> {
    requireGroupId(groupId);
    const raw = await this.requestJson(this.graphUrl(`${encodeURIComponent(groupId)}/invite_link`), {
      method: 'POST',
      body: { messaging_product: 'whatsapp' },
    });
    return { inviteLink: isJsonObject(raw) ? str(raw['invite_link']) : undefined, raw };
  }

  /**
   * Lists the pending join requests of a group.
   *
   * @param groupId - Group id
   * @returns Requests (identified by phone and/or BSUID) and paging
   * @throws {WhatsAppValidationError} When the id is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async listJoinRequests(groupId: string): Promise<ListJoinRequestsResult> {
    requireGroupId(groupId);
    const raw = await this.requestJson(this.graphUrl(`${encodeURIComponent(groupId)}/join_requests`), { method: 'GET' });
    const data = isJsonObject(raw) && isJsonArray(raw['data']) ? raw['data'] : [];

    return {
      requests: data.filter(isJsonObject).flatMap((entry) => {
        const id = str(entry['join_request_id']);
        return id
          ? [{ id, ...participantOf(entry), ...(str(entry['creation_timestamp']) ? { createdAt: str(entry['creation_timestamp']) } : {}) }]
          : [];
      }),
      paging: pagingOf(raw),
      raw,
    };
  }

  /**
   * Approves join requests.
   *
   * @param groupId - Group id
   * @param requestIds - Join request ids
   * @returns Ids approved and the entries that failed
   * @throws {WhatsAppValidationError} When the id or the list is empty
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async approveJoinRequests(groupId: string, requestIds: string[]): Promise<JoinRequestsResult> {
    return this.changeJoinRequests(groupId, requestIds, 'POST', 'approved_join_requests');
  }

  /**
   * Rejects join requests.
   *
   * @param groupId - Group id
   * @param requestIds - Join request ids
   * @returns Ids rejected and the entries that failed
   * @throws {WhatsAppValidationError} When the id or the list is empty
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async rejectJoinRequests(groupId: string, requestIds: string[]): Promise<JoinRequestsResult> {
    return this.changeJoinRequests(groupId, requestIds, 'DELETE', 'rejected_join_requests');
  }

  /**
   * Removes participants (up to 8). There is no add-participant API: people join through the invite link.
   * A BSUID goes in `user_id`, never in `user`.
   *
   * @param groupId - Group id
   * @param targets - Phones or BSUIDs to remove
   * @returns Whether Meta accepted the request
   * @throws {WhatsAppValidationError} When the list is empty, has more than 8 entries or a blank value
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async removeParticipants(groupId: string, targets: WhatsAppGroupParticipantTarget[]): Promise<GroupActionResult> {
    requireGroupId(groupId);
    if (!Array.isArray(targets) || targets.length === 0 || targets.length > MAX_REMOVED_PARTICIPANTS) {
      throw new WhatsAppValidationError(`WhatsApp removeParticipants needs 1 to ${MAX_REMOVED_PARTICIPANTS} participants`);
    }

    const raw = await this.requestJson(this.graphUrl(`${encodeURIComponent(groupId)}/participants`), {
      method: 'DELETE',
      body: {
        messaging_product: 'whatsapp',
        participants: targets.map((target): JsonObject => {
          const value = 'bsuid' in target ? target.bsuid : target.phone;
          if (!isNonEmptyString(value)) throw new WhatsAppValidationError('WhatsApp participant is required');
          return 'bsuid' in target ? { user_id: value } : { user: value };
        }),
      },
    });
    return { success: isJsonObject(raw) && raw['success'] === true, raw };
  }

  private async changeJoinRequests(
    groupId: string,
    requestIds: string[],
    method: 'POST' | 'DELETE',
    succeededKey: 'approved_join_requests' | 'rejected_join_requests',
  ): Promise<JoinRequestsResult> {
    requireGroupId(groupId);
    if (!Array.isArray(requestIds) || requestIds.length === 0) {
      throw new WhatsAppValidationError('WhatsApp join request ids are required');
    }

    const raw = await this.requestJson(this.graphUrl(`${encodeURIComponent(groupId)}/join_requests`), {
      method,
      body: { messaging_product: 'whatsapp', join_requests: requestIds },
    });
    const root = isJsonObject(raw) ? raw : {};
    return {
      succeeded: isJsonArray(root[succeededKey]) ? root[succeededKey].map(String) : [],
      failed: isJsonArray(root['failed_join_requests']) ? root['failed_join_requests'] : [],
      raw,
    };
  }
}
