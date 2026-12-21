/** Amount in centavos: `value` is the amount multiplied by `offset` (R$ 12,34 is `1234`). Meta requires `offset: 100` for BRL. */
export type WhatsAppBrlAmount = { value: number; offset: 100 };

/** {@link WhatsAppBrlAmount} with a short label shown in the order (up to 60 characters). */
export type WhatsAppBrlAmountWithDescription = WhatsAppBrlAmount & { description?: string };

/** Dynamic Pix code. `merchant_name`, `key` and `key_type` are displayed to the buyer for information only. */
export type WhatsAppPixDynamicCode = {
  /** Copy-and-paste ("Pix Copia e Cola") payload that the buyer pastes in the bank app. */
  code: string;
  merchant_name: string;
  key: string;
  key_type: 'CPF' | 'CNPJ' | 'EMAIL' | 'PHONE' | 'EVP';
  /** `APPSWITCH` opens the bank app (+55 sending number and an active Pix key required); default is `COPYPASTE`. */
  flow_type?: 'APPSWITCH' | 'COPYPASTE';
};

/** One payment option of an `order_details` message. Include only the object that matches `type`. */
export type WhatsAppPaymentSetting =
  | { type: 'pix_dynamic_code'; pix_dynamic_code: WhatsAppPixDynamicCode }
  | { type: 'payment_link'; payment_link: { uri: string } }
  | { type: 'boleto'; boleto: { digitable_line: string } }
  | { type: 'offsite_card_pay'; offsite_card_pay: { last_four_digits: string; credential_id: string } };

/** Item of the itemized order. */
export type WhatsAppOrderItem = {
  /** Content ID of the item in the catalog. */
  retailer_id: string;
  /** Displayed name, up to 60 characters. */
  name: string;
  /** Unit price. */
  amount: WhatsAppBrlAmount;
  quantity: number;
  /** Discounted unit price; when present it replaces `amount` in the subtotal. */
  sale_amount?: WhatsAppBrlAmount;
};

/** Itemized order attached to an `order_details` message. */
export type WhatsAppOrderDetailsOrder = {
  /** Meta only accepts `pending` when the order is created. */
  status: 'pending';
  catalog_id?: string;
  /** The payment button is disabled after `timestamp` (UTC seconds, at least 300 s ahead). */
  expiration?: { timestamp: string; description: string };
  items: WhatsAppOrderItem[];
  subtotal: WhatsAppBrlAmount;
  /** Required by Meta; may be zero (the line is then hidden). */
  tax: WhatsAppBrlAmountWithDescription;
  shipping?: WhatsAppBrlAmountWithDescription;
  discount?: WhatsAppBrlAmountWithDescription & { discount_program_name?: string };
};

/**
 * Payment request of the Payments API for Brazil (`order_details`). WhatsApp does not reconcile payments:
 * the PSP/bank confirms them and the business sends an `order_status` afterwards.
 */
export type WhatsAppOrderDetailsInteractive = {
  type: 'order_details';
  /** Thumbnail image; without it Meta uses the first item image. */
  header?: { type: 'image'; image: { link: string } };
  /** Up to 1024 characters. */
  body: { text: string };
  /** Up to 60 characters. */
  footer?: { text: string };
  action: {
    name: 'review_and_pay';
    parameters: {
      /** Unique per business and per message; letters, digits, `_`, `-`, `.`; up to 60 characters. */
      reference_id: string;
      type: 'digital-goods' | 'physical-goods';
      payment_type: 'br';
      payment_settings?: WhatsAppPaymentSetting[];
      currency: 'BRL';
      /** Must equal subtotal + tax + shipping - discount when `order` is present. */
      total_amount: WhatsAppBrlAmount;
      order?: WhatsAppOrderDetailsOrder;
    };
  };
};

/** Order status accepted by `order_status`. */
export type WhatsAppOrderStatusValue =
  | 'pending'
  | 'processing'
  | 'partially_shipped'
  | 'shipped'
  | 'completed'
  | 'canceled';

/** Payment status accepted by `order_status`. `captured` shows the "paid" label. */
export type WhatsAppPaymentStatusValue = 'pending' | 'captured' | 'failed';

/** Status update of an order previously sent with `order_details`. */
export type WhatsAppOrderStatusInteractive = {
  type: 'order_status';
  header?: { type: 'image'; image: { link: string } };
  /** Required, up to 1024 characters. */
  body: { text: string };
  footer?: { text: string };
  action: {
    name: 'review_order';
    parameters: {
      /** The `reference_id` of the `order_details` message. */
      reference_id: string;
      /** Up to 120 characters for `description`. */
      order?: { status: WhatsAppOrderStatusValue; description?: string };
      payment?: { status: WhatsAppPaymentStatusValue; /** Epoch seconds. */ timestamp?: number };
    };
  };
};
