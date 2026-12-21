import type { JsonValue } from './Json.js';
import { WhatsAppValidationError } from './WhatsAppErrors.js';

export function isNonEmptyString(value: JsonValue | undefined): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function normalizeBaseUrl(baseUrl: string): string {
  let value = baseUrl;
  while (value.endsWith('/')) value = value.slice(0, -1);
  return value;
}

export function normalizePath(path: string): string {
  let value = path;
  while (value.startsWith('/')) value = value.slice(1);
  while (value.endsWith('/')) value = value.slice(0, -1);
  return value;
}

export function joinPath(left: string, right: string): string {
  const normalizedLeft = normalizePath(left);
  const normalizedRight = normalizePath(right);

  if (!normalizedLeft) return normalizedRight;
  if (!normalizedRight) return normalizedLeft;
  return `${normalizedLeft}/${normalizedRight}`;
}

export function buildGraphUrl(
  baseUrl: string,
  apiVersion: string,
  path: string,
  query?: Record<string, string | undefined>,
): string {
  const normalizedBaseUrl = normalizeBaseUrl(baseUrl);
  const normalizedPath = path.replace(/^\/+/, '');

  const url = `${normalizedBaseUrl}/${apiVersion}/${normalizedPath}`;

  if (!query) return url;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (isNonEmptyString(value)) params.set(key, value);
  }

  const queryString = params.toString();
  return queryString ? `${url}?${queryString}` : url;
}

/**
 * Validates the Graph API version supplied by the caller. The SDK has no implicit default so that the
 * version in use is always an explicit, auditable decision (see `WHATSAPP_GRAPH_API_DEFAULT_VERSION`).
 *
 * @param apiVersion - Version such as `v27.0`
 * @returns The same version when it is a non-empty string
 * @throws {WhatsAppValidationError} When the version is missing or blank
 */
export function requireApiVersion(apiVersion: JsonValue | undefined): string {
  if (!isNonEmptyString(apiVersion)) {
    throw new WhatsAppValidationError('WhatsApp apiVersion is required');
  }
  return apiVersion;
}
