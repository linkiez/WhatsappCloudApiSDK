/**
 * Graph API version helpers.
 *
 * The Meta Graph API is versioned and each version is supported for a limited time. Clients of this SDK must always
 * state the version they call (there is no implicit default), and applications can use the helpers below to pick a
 * sane default and to warn before a version expires.
 */

/**
 * Newest Graph API version known to this SDK. Applications should use it as the fallback when an account has no
 * explicit version.
 */
export const WHATSAPP_GRAPH_API_DEFAULT_VERSION = 'v27.0';

/**
 * Known Graph API expiry dates (UTC, `YYYY-MM-DD`) keyed by version.
 *
 * Source: Meta Graph API changelog (https://developers.facebook.com/documentation/development/graph-api/changelog),
 * read on 2026-12-21. Meta publishes no machine-readable calendar, so this table is static and must be extended when a
 * new expiry date is announced. Versions without an announced date are intentionally absent.
 */
export const WHATSAPP_GRAPH_API_EXPIRY: Readonly<Record<string, string>> = {
  'v20.0': '2026-09-24',
  'v21.0': '2027-01-21',
  'v22.0': '2027-05-20',
  'v23.0': '2027-10-08',
  'v24.0': '2028-02-18',
  'v25.0': '2028-07-29',
};

/**
 * Support status of a Graph API version.
 */
export type GraphApiVersionStatus = {
  /** Normalized version (always prefixed with `v`). */
  version: string;
  /** Expiry date (`YYYY-MM-DD`), or `null` when unknown. */
  expiresAt: string | null;
  /** True when the version has already expired (the expiry day itself counts as expired). */
  expired: boolean;
  /** Whole days until expiry (negative when expired), or `null` when the expiry date is unknown. */
  daysUntilExpiry: number | null;
};

const MS_PER_DAY = 86_400_000;

/**
 * Reports whether a Graph API version is expired or about to expire.
 *
 * @param version - Version such as `v21.0` (the `v` prefix is optional)
 * @param now - Reference instant (defaults to the current time)
 * @returns Expiry status; `expiresAt` and `daysUntilExpiry` are `null` for versions without a known date
 * @example
 * ```typescript
 * const status = getGraphApiVersionStatus('v21.0');
 * if (status.daysUntilExpiry !== null && status.daysUntilExpiry < 60) warn();
 * ```
 */
export function getGraphApiVersionStatus(
  version: string,
  now: Date = new Date(),
): GraphApiVersionStatus {
  const trimmed = version.trim();
  const normalized = trimmed.startsWith('v') ? trimmed : `v${trimmed}`;
  const expiresAt = WHATSAPP_GRAPH_API_EXPIRY[normalized] ?? null;

  if (expiresAt === null) {
    return { version: normalized, expiresAt: null, expired: false, daysUntilExpiry: null };
  }

  const diff = Date.parse(`${expiresAt}T00:00:00.000Z`) - now.getTime();
  // `+ 0` turns -0 into 0 when the expiry day starts exactly now.
  const daysUntilExpiry = Math.ceil(diff / MS_PER_DAY) + 0;

  return { version: normalized, expiresAt, expired: diff <= 0, daysUntilExpiry };
}
