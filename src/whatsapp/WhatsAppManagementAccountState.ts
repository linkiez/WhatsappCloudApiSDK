import type { JsonValue } from './Json.js';
import { isJsonArray, isJsonObject } from './Json.js';
import type {
  GetHealthStatusResult,
  HealthStatusEntity,
  HealthStatusError,
  PhoneNumberState,
  SubscribedApp,
} from './WhatsAppManagementTypes.js';

/** Fields requested for a phone number state snapshot. */
export const PHONE_NUMBER_STATE_FIELDS = [
  'display_phone_number',
  'status',
  'quality_rating',
  'messaging_limit_tier',
  'throughput',
  'verified_name',
  'name_status',
] as const;

function str(value: JsonValue | undefined): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function code(value: JsonValue | undefined): number | string | undefined {
  return typeof value === 'number' || typeof value === 'string' ? value : undefined;
}

function objectsOf(value: JsonValue | undefined): Array<Record<string, JsonValue>> {
  return isJsonArray(value) ? value.filter(isJsonObject) : [];
}

/**
 * Maps the `GET /<WABA_ID>/subscribed_apps` body.
 *
 * @param raw - Parsed Graph response
 * @returns Subscribed apps (empty when the body has no `data` array)
 */
export function mapSubscribedApps(raw: JsonValue | undefined): SubscribedApp[] {
  const data = isJsonObject(raw) ? raw['data'] : undefined;

  return objectsOf(data).map((item) => {
    const api = item['whatsapp_business_api_data'];
    const apiData = isJsonObject(api) ? api : {};
    const app: SubscribedApp = {};
    const id = str(apiData['id']);
    const name = str(apiData['name']);
    const link = str(apiData['link']);
    const override = str(item['override_callback_uri']);
    if (id) app.id = id;
    if (name) app.name = name;
    if (link) app.link = link;
    if (override) app.overrideCallbackUri = override;
    return app;
  });
}

function mapHealthError(item: Record<string, JsonValue>): HealthStatusError {
  return {
    code: code(item['error_code']),
    description: str(item['error_description']),
    possibleSolution: str(item['possible_solution']),
  };
}

function mapHealthEntity(item: Record<string, JsonValue>): HealthStatusEntity {
  const additional = item['additional_info'];
  return {
    entityType: str(item['entity_type']),
    id: str(item['id']),
    canSendMessage: str(item['can_send_message']),
    errors: objectsOf(item['errors']).map(mapHealthError),
    additionalInfo: isJsonArray(additional)
      ? additional.filter((entry): entry is string => typeof entry === 'string')
      : [],
  };
}

/**
 * Maps the `?fields=health_status` response of a WABA, phone number or template node.
 *
 * @param raw - Parsed Graph response
 * @returns Overall sending availability and per-entity details
 */
export function mapHealthStatus(
  raw: JsonValue | undefined,
): Omit<GetHealthStatusResult, 'raw'> {
  const health = isJsonObject(raw) ? raw['health_status'] : undefined;
  if (!isJsonObject(health)) return { entities: [] };

  return {
    canSendMessage: str(health['can_send_message']),
    entities: objectsOf(health['entities']).map(mapHealthEntity),
  };
}

/**
 * Maps a phone number node into its quality, limit, throughput and display name state.
 *
 * @param raw - Parsed Graph response
 * @returns Phone number state (fields Meta did not return stay undefined)
 */
export function mapPhoneNumberState(raw: JsonValue | undefined): PhoneNumberState {
  const node = isJsonObject(raw) ? raw : {};
  const throughput = node['throughput'];

  return {
    id: str(node['id']),
    displayPhoneNumber: str(node['display_phone_number']),
    status: str(node['status']),
    qualityRating: str(node['quality_rating']),
    messagingLimitTier:
      str(node['messaging_limit_tier']) ??
      str(node['whatsapp_business_manager_messaging_limit']),
    throughputLevel: isJsonObject(throughput) ? str(throughput['level']) : undefined,
    verifiedName: str(node['verified_name']),
    nameStatus: str(node['name_status']),
    raw,
  };
}
