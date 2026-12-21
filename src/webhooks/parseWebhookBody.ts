import type { JsonObject, JsonValue } from '../whatsapp/Json.js';
import { isJsonArray, isJsonObject } from '../whatsapp/Json.js';
import { WhatsAppValidationError } from '../whatsapp/WhatsAppErrors.js';
import type {
  ParsedWhatsAppWebhook,
  ParsedWhatsAppWebhookChange,
  WhatsAppWebhookField,
} from './WhatsAppWebhookTypes.js';
import { WHATSAPP_WEBHOOK_FIELDS } from './WhatsAppWebhookTypes.js';

const WABA_OBJECT = 'whatsapp_business_account';
const KNOWN_FIELDS: ReadonlySet<string> = new Set(WHATSAPP_WEBHOOK_FIELDS);

function decodeBody(body: JsonValue | string | Uint8Array): JsonValue {
  if (typeof body !== 'string' && !(body instanceof Uint8Array)) return body;

  const text = typeof body === 'string' ? body : new TextDecoder().decode(body);
  try {
    return JSON.parse(text) as JsonValue;
  } catch {
    throw new WhatsAppValidationError('WhatsApp webhook body is not valid JSON');
  }
}

function toChange(
  entryId: string,
  entryTime: number | undefined,
  raw: JsonValue,
): ParsedWhatsAppWebhookChange | undefined {
  if (!isJsonObject(raw)) return undefined;
  const field = raw['field'];
  const value = raw['value'];
  if (typeof field !== 'string' || field.length === 0 || !isJsonObject(value)) return undefined;

  const base = entryTime === undefined ? { entryId } : { entryId, entryTime };
  if (KNOWN_FIELDS.has(field)) {
    // The field was just checked against the typed field list, so `value` has the shape the map declares for it.
    return { ...base, field: field as WhatsAppWebhookField, value, known: true } as ParsedWhatsAppWebhookChange;
  }
  return { ...base, field, value: value as JsonObject, known: false };
}

/**
 * Flattens a Meta webhook into one typed item per `entry[].changes[]`.
 *
 * Meta batches several entries and changes in a single POST, so reading only `entry[0].changes[0]` loses events.
 * Malformed entries or changes are counted in `invalidChanges` and skipped; they never discard the rest of the batch.
 *
 * @param body - Parsed JSON, or the raw body as string/bytes
 * @returns The object type, every change in payload order and the number of dropped malformed items
 * @throws {WhatsAppValidationError} When the body is not JSON, not an object, not a `whatsapp_business_account`
 *   payload or has no `entry` array
 * @example
 * ```typescript
 * for (const change of parseWebhookBody(rawBody).changes) {
 *   if (change.field === 'message_template_status_update') handle(change.value.event);
 * }
 * ```
 */
export function parseWebhookBody(body: JsonValue | string | Uint8Array): ParsedWhatsAppWebhook {
  const payload = decodeBody(body);

  if (!isJsonObject(payload) || payload['object'] !== WABA_OBJECT) {
    throw new WhatsAppValidationError('WhatsApp webhook object must be whatsapp_business_account');
  }
  const entries = payload['entry'];
  if (!isJsonArray(entries)) {
    throw new WhatsAppValidationError('WhatsApp webhook entry must be an array');
  }

  const changes: ParsedWhatsAppWebhookChange[] = [];
  let invalidChanges = 0;

  for (const entry of entries) {
    if (!isJsonObject(entry) || typeof entry['id'] !== 'string' || entry['id'].length === 0) {
      invalidChanges += 1;
      continue;
    }
    const entryTime = typeof entry['time'] === 'number' ? entry['time'] : undefined;
    const rawChanges = entry['changes'];
    if (!isJsonArray(rawChanges)) continue;

    for (const raw of rawChanges) {
      const change = toChange(entry['id'], entryTime, raw);
      if (change) changes.push(change);
      else invalidChanges += 1;
    }
  }

  return { object: WABA_OBJECT, changes, invalidChanges };
}
