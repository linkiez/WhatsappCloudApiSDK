import { WhatsAppValidationError } from './WhatsAppErrors.js';
import type {
  WhatsAppBrlAmount,
  WhatsAppOrderDetailsInteractive,
  WhatsAppOrderStatusInteractive,
  WhatsAppPaymentSetting,
} from './WhatsAppPaymentMessageTypes.js';

const REFERENCE_ID_PATTERN = /^[A-Za-z0-9_.-]{1,60}$/;
const BRL_OFFSET = 100;

function requireReferenceId(referenceId: string): void {
  if (typeof referenceId !== 'string' || !REFERENCE_ID_PATTERN.test(referenceId)) {
    throw new WhatsAppValidationError(
      'WhatsApp reference_id must have 1 to 60 characters: letters, digits, underscore, dash or dot',
    );
  }
}

function requireAmount(label: string, amount: WhatsAppBrlAmount | undefined): number {
  if (!amount || !Number.isInteger(amount.value) || amount.value < 0 || amount.offset !== BRL_OFFSET) {
    throw new WhatsAppValidationError(
      `WhatsApp ${label} must be a non-negative integer in centavos with offset 100`,
    );
  }
  return amount.value;
}

function requirePaymentSetting(setting: WhatsAppPaymentSetting): void {
  const payload = (setting as Record<string, unknown>)[setting?.type];
  if (!payload || typeof payload !== 'object') {
    throw new WhatsAppValidationError(
      `WhatsApp payment_settings entry of type ${String(setting?.type)} needs the ${String(setting?.type)} object`,
    );
  }
}

function requireOrderBreakdown(parameters: WhatsAppOrderDetailsInteractive['action']['parameters']): void {
  const { order } = parameters;
  if (!order) return;
  if (!Array.isArray(order.items) || order.items.length === 0) {
    throw new WhatsAppValidationError('WhatsApp order needs at least one item');
  }

  const itemsTotal = order.items.reduce((sum, item) => {
    requireAmount('order item amount', item.amount);
    const unit = item.sale_amount ? requireAmount('order item sale_amount', item.sale_amount) : item.amount.value;
    return sum + unit * item.quantity;
  }, 0);
  const subtotal = requireAmount('order subtotal', order.subtotal);
  if (subtotal !== itemsTotal) {
    throw new WhatsAppValidationError('WhatsApp order subtotal must equal the sum of item prices times quantity');
  }

  const expected =
    subtotal +
    requireAmount('order tax', order.tax) +
    (order.shipping ? requireAmount('order shipping', order.shipping) : 0) -
    (order.discount ? requireAmount('order discount', order.discount) : 0);
  if (parameters.total_amount.value !== expected) {
    throw new WhatsAppValidationError(
      'WhatsApp total_amount must equal order subtotal + tax + shipping - discount',
    );
  }
}

/**
 * Validates the rules Meta enforces on `order_details` and `order_status` so that a malformed charge fails
 * before the request: `reference_id` format, centavo amounts, payment setting payloads and order arithmetic.
 *
 * @param interactive - Interactive payload about to be sent
 * @throws {WhatsAppValidationError} When a rule is broken
 */
export function assertValidCommerceInteractive(
  interactive: WhatsAppOrderDetailsInteractive | WhatsAppOrderStatusInteractive,
): void {
  const parameters = interactive.action?.parameters;
  requireReferenceId(parameters?.reference_id);
  if (interactive.type === 'order_status') return;

  const details = (interactive as WhatsAppOrderDetailsInteractive).action.parameters;
  if (requireAmount('total_amount', details.total_amount) === 0) {
    throw new WhatsAppValidationError('WhatsApp total_amount must be greater than zero');
  }
  details.payment_settings?.forEach(requirePaymentSetting);
  requireOrderBreakdown(details);
}
