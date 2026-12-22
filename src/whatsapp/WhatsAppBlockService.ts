import { isJsonArray, isJsonObject, type JsonObject, type JsonValue } from './Json.js';
import type {
  ListBlockedUsersParams,
  ListBlockedUsersResult,
  WhatsAppBlockedUser,
  WhatsAppBlockFailure,
  WhatsAppBlockResult,
  WhatsAppBlockTarget,
} from './WhatsAppBlockTypes.js';
import { WhatsAppValidationError } from './WhatsAppErrors.js';
import { WhatsAppPhoneBase } from './WhatsAppPhoneBase.js';

const MAX_BLOCK_USERS = 1000;

function str(value: JsonValue | undefined): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function toBlockedUser(entry: JsonValue): WhatsAppBlockedUser | undefined {
  if (!isJsonObject(entry)) return undefined;
  return {
    ...(str(entry['input']) ? { input: str(entry['input']) } : {}),
    ...(str(entry['wa_id']) ? { waId: str(entry['wa_id']) } : {}),
    ...(str(entry['user_id']) ? { userId: str(entry['user_id']) } : {}),
  };
}

function toFailure(entry: JsonValue): WhatsAppBlockFailure | undefined {
  if (!isJsonObject(entry)) return undefined;
  const errors = isJsonArray(entry['errors']) ? entry['errors'] : [];
  return {
    ...(str(entry['input']) ? { input: str(entry['input']) } : {}),
    errors: errors.filter(isJsonObject).map((error) => {
      const data = isJsonObject(error['error_data']) ? error['error_data'] : undefined;
      const code = error['code'];
      return {
        ...(typeof code === 'number' || typeof code === 'string' ? { code } : {}),
        ...(str(error['message']) ? { message: str(error['message']) } : {}),
        ...(str(data?.['details']) ? { details: str(data?.['details']) } : {}),
      };
    }),
  };
}

function listOf(container: JsonObject | undefined, key: string): JsonValue[] {
  const value = container?.[key];
  return isJsonArray(value) ? value : [];
}

/**
 * Blocks, unblocks and lists contacts of a business phone number (`/<PHONE_ID>/block_users`).
 * Only users who messaged the business in the last 24 hours can be blocked.
 *
 * @example
 * ```typescript
 * const blocks = new WhatsAppBlockClient({ accessToken, apiVersion, phoneNumberId });
 * const { changed, failed } = await blocks.blockUsers([{ phone: '+5511999999999' }, { bsuid: 'BR.123' }]);
 * ```
 */
export default class WhatsAppBlockClient extends WhatsAppPhoneBase {
  /**
   * Blocks users (up to 1000 per call). A BSUID is sent as `user_id`, never as `user`.
   *
   * @param targets - Phones or BSUIDs to block
   * @returns Users blocked and users that failed; a partial failure does not throw
   * @throws {WhatsAppValidationError} When the list is empty, over 1000 entries or has a blank value
   * @throws {WhatsAppApiError} When the call fails without a per-user result
   */
  async blockUsers(targets: WhatsAppBlockTarget[]): Promise<WhatsAppBlockResult> {
    return this.changeBlock('POST', targets, 'added_users');
  }

  /**
   * Unblocks users (up to 1000 per call).
   *
   * @param targets - Phones or BSUIDs to unblock
   * @returns Users unblocked and users that failed; a partial failure does not throw
   * @throws {WhatsAppValidationError} When the list is empty, over 1000 entries or has a blank value
   * @throws {WhatsAppApiError} When the call fails without a per-user result
   */
  async unblockUsers(targets: WhatsAppBlockTarget[]): Promise<WhatsAppBlockResult> {
    return this.changeBlock('DELETE', targets, 'removed_users');
  }

  /**
   * Lists the users currently blocked.
   *
   * @param params - Page size and cursors (optional)
   * @returns Blocked users and the paging cursors
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async listBlockedUsers(params: ListBlockedUsersParams = {}): Promise<ListBlockedUsersResult> {
    const raw = await this.requestJson(
      this.phoneUrl('block_users', {
        limit: params.limit === undefined ? undefined : String(params.limit),
        after: params.after,
        before: params.before,
      }),
      { method: 'GET' },
    );
    const root = isJsonObject(raw) ? raw : undefined;
    const cursors = isJsonObject(root?.['paging']) && isJsonObject(root['paging']['cursors'])
      ? root['paging']['cursors']
      : undefined;
    const after = str(cursors?.['after']);
    const before = str(cursors?.['before']);
    const hasNext = isJsonObject(root?.['paging']) && str(root['paging']['next']) !== undefined;

    return {
      users: listOf(root, 'data').filter(isJsonObject).map((entry) => ({
        ...(str(entry['wa_id']) ? { waId: str(entry['wa_id']) } : {}),
        ...(str(entry['user_id']) ? { userId: str(entry['user_id']) } : {}),
      })),
      ...(after || before || hasNext
        ? { paging: { ...(after ? { after } : {}), ...(before ? { before } : {}), hasNext } }
        : {}),
      raw,
    };
  }

  private async changeBlock(
    method: 'POST' | 'DELETE',
    targets: WhatsAppBlockTarget[],
    changedKey: 'added_users' | 'removed_users',
  ): Promise<WhatsAppBlockResult> {
    if (!Array.isArray(targets) || targets.length === 0) {
      throw new WhatsAppValidationError('WhatsApp block users list must not be empty');
    }
    if (targets.length > MAX_BLOCK_USERS) {
      throw new WhatsAppValidationError(`WhatsApp block users accepts at most ${MAX_BLOCK_USERS} users per call`);
    }

    const result = await this.requestRaw(this.phoneUrl('block_users'), {
      method,
      body: {
        messaging_product: 'whatsapp',
        block_users: targets.map(toWireUser),
      },
    });

    // Mixed results come back with an error status and the per-user outcome in `block_users`.
    const root = isJsonObject(result.body) ? result.body : undefined;
    const block = isJsonObject(root?.['block_users']) ? root['block_users'] : undefined;
    if (!block) this.ensureSuccess(result);

    return {
      changed: listOf(block, changedKey).map(toBlockedUser).filter((u): u is WhatsAppBlockedUser => !!u),
      failed: listOf(block, 'failed_users').map(toFailure).filter((f): f is WhatsAppBlockFailure => !!f),
      raw: result.body,
    };
  }
}

function toWireUser(target: WhatsAppBlockTarget): JsonObject {
  if ('bsuid' in target) {
    if (!target.bsuid?.trim()) throw new WhatsAppValidationError('WhatsApp block bsuid is required');
    return { user_id: target.bsuid };
  }
  if (!target.phone?.trim()) throw new WhatsAppValidationError('WhatsApp block phone is required');
  return { user: target.phone };
}
