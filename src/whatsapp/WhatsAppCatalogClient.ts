import { isJsonArray, isJsonObject, type JsonObject, type JsonValue } from './Json.js';
import type {
  ListCatalogProductsParams,
  ListCatalogProductsResult,
  WhatsAppCatalogPaging,
  WhatsAppCatalogProduct,
} from './WhatsAppCatalogTypes.js';
import { WhatsAppValidationError } from './WhatsAppErrors.js';
import { WhatsAppManagementBase } from './WhatsAppManagementBase.js';
import { isNonEmptyString } from './whatsAppUtils.js';

export type * from './WhatsAppCatalogTypes.js';

/** Fields read by `listCatalogProducts` when the caller does not choose any. */
export const DEFAULT_CATALOG_PRODUCT_FIELDS: readonly string[] = [
  'id',
  'retailer_id',
  'name',
  'description',
  'price',
  'currency',
  'availability',
  'image_url',
  'url',
];

const OPTIONAL_PRODUCT_FIELDS = [
  'retailer_id',
  'name',
  'description',
  'price',
  'currency',
  'availability',
  'image_url',
  'url',
] as const;

function productOf(entry: JsonObject): WhatsAppCatalogProduct | undefined {
  if (!isNonEmptyString(entry['id'])) return undefined;
  const product: WhatsAppCatalogProduct = { id: entry['id'] };
  for (const field of OPTIONAL_PRODUCT_FIELDS) {
    const value = entry[field];
    if (typeof value === 'string' && value.length > 0) product[field] = value;
  }
  return product;
}

function pagingOf(raw: JsonValue | undefined): WhatsAppCatalogPaging | undefined {
  const paging = isJsonObject(raw) ? raw['paging'] : undefined;
  if (!isJsonObject(paging)) return undefined;
  const cursors = isJsonObject(paging['cursors']) ? paging['cursors'] : {};
  const after = typeof cursors['after'] === 'string' ? cursors['after'] : undefined;
  const before = typeof cursors['before'] === 'string' ? cursors['before'] : undefined;
  return {
    ...(after ? { after } : {}),
    ...(before ? { before } : {}),
    hasNext: typeof paging['next'] === 'string' && paging['next'].length > 0,
  };
}

/**
 * Reads the Commerce catalog connected to the WhatsApp Business Account. The catalog id comes from the
 * account (`catalogId` of the channel configuration); the token needs the `catalog_management` permission.
 */
export default class WhatsAppCatalogClient extends WhatsAppManagementBase {
  /**
   * Lists one page of the products of a catalog (`GET /<CATALOG_ID>/products`).
   *
   * @param catalogId - Catalog id
   * @param params - Page size, `after` cursor and fields (optional)
   * @returns The products that carry an `id`, the paging cursors and the raw response
   * @throws {WhatsAppValidationError} When the catalog id is blank or `limit` is not a positive integer
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   * @example
   * ```typescript
   * const page = await catalogs.listCatalogProducts('123', { limit: 50 });
   * const next = page.paging?.hasNext ? page.paging.after : undefined;
   * ```
   */
  async listCatalogProducts(
    catalogId: string,
    params: ListCatalogProductsParams = {},
  ): Promise<ListCatalogProductsResult> {
    if (!isNonEmptyString(catalogId)) {
      throw new WhatsAppValidationError('WhatsApp catalogId is required');
    }
    if (params.limit !== undefined && !(Number.isInteger(params.limit) && params.limit > 0)) {
      throw new WhatsAppValidationError('WhatsApp catalog products limit must be a positive integer');
    }

    const raw = await this.requestJson(
      this.graphUrl(`${catalogId}/products`, {
        fields: (params.fields ?? DEFAULT_CATALOG_PRODUCT_FIELDS).join(','),
        limit: params.limit === undefined ? undefined : String(params.limit),
        after: params.after,
      }),
      { method: 'GET' },
    );
    const data = isJsonObject(raw) ? raw['data'] : undefined;

    return {
      products: (isJsonArray(data) ? data : []).filter(isJsonObject).flatMap((entry) => {
        const product = productOf(entry);
        return product ? [product] : [];
      }),
      paging: pagingOf(raw),
      raw,
    };
  }
}
