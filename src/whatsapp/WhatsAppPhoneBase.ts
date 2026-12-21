import { WhatsAppValidationError } from './WhatsAppErrors.js';
import { WhatsAppManagementBase } from './WhatsAppManagementBase.js';
import type { WhatsAppManagementClientOptions } from './WhatsAppManagementTypes.js';
import { isNonEmptyString } from './whatsAppUtils.js';

/** Options of the clients bound to one WhatsApp Business phone number. */
export type WhatsAppPhoneClientOptions = WhatsAppManagementClientOptions & {
  phoneNumberId: string;
};

/**
 * Transport shared by the clients bound to a phone number (messages, groups, calling, blocking).
 */
export class WhatsAppPhoneBase extends WhatsAppManagementBase {
  protected readonly phoneNumberId: string;

  constructor(options: WhatsAppPhoneClientOptions) {
    super(options);
    if (!isNonEmptyString(options?.phoneNumberId)) {
      throw new WhatsAppValidationError('WhatsApp phoneNumberId is required');
    }
    this.phoneNumberId = options.phoneNumberId;
  }

  /**
   * Builds a Graph URL below the phone number node.
   *
   * @param edge - Edge name such as `messages`, `groups` or `calls`
   * @param query - Query parameters; blank values are skipped
   * @returns The absolute URL
   */
  protected phoneUrl(edge: string, query?: Record<string, string | undefined>): string {
    return this.graphUrl(`${this.phoneNumberId}/${edge}`, query);
  }
}
