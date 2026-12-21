/** Number or numeric string (Meta sends quantities and prices both ways). */
type NumberLike = number | string;

/** One line of an order the customer sent from the catalog cart. */
export type WhatsAppInboundOrderItem = {
  /** Content ID (SKU) of the item in the catalog. */
  product_retailer_id: string;
  quantity: NumberLike;
  /** Unit price in `currency` units (decimal, not centavos). */
  item_price: NumberLike;
  currency: string;
};

/** Payload of an inbound `order` message (cart sent by the customer). */
export type WhatsAppInboundOrder = {
  catalog_id?: string;
  /** Free text the customer typed with the cart. */
  text?: string;
  product_items?: WhatsAppInboundOrderItem[];
};

/** Transaction attempt reported in a payment status. */
export type WhatsAppPaymentTransaction = {
  id?: string;
  pg_transaction_id?: string;
  type?: string;
  /** `pending`, `success` or `failed`. */
  status?: string;
  created_timestamp?: NumberLike;
  updated_timestamp?: NumberLike;
  method?: { type?: string };
  error?: { code?: string; reason?: string };
};

/**
 * `payment` object of a `statuses[]` entry with `type: 'payment'`. Documented by Meta for the payment gateway
 * integration; for Brazil (Pix, boleto, links) the same shape is assumed and every field is optional except
 * `reference_id`. Meta states these notifications must not be trusted alone: confirm with the PSP/bank.
 */
export type WhatsAppPaymentStatusPayload = {
  /** The `reference_id` sent in the `order_details` message. */
  reference_id: string;
  amount?: { value: number; offset: number };
  currency?: string;
  transaction?: WhatsAppPaymentTransaction;
};
