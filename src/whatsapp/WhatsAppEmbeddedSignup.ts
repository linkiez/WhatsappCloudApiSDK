/**
 * Embedded Signup `extras.featureType` values. `whatsapp_business_app_onboarding` lets a business keep using
 * the WhatsApp Business app on the same number (coexistence).
 */
export type WhatsAppEmbeddedSignupFeatureType = 'whatsapp_business_app_onboarding';

/** `extras` object of the Embedded Signup `FB.login` configuration. */
export type WhatsAppEmbeddedSignupExtras = {
  setup: Record<string, never>;
  featureType?: WhatsAppEmbeddedSignupFeatureType;
  sessionInfoVersion: string;
};

/**
 * Builds the `extras` of the Embedded Signup `FB.login` call (client-side configuration; the SDK does not run
 * the flow). Pass the result to `FB.login(callback, { config_id, response_type: 'code', override_default_response_type: true, extras })`.
 *
 * @param options - Feature type (omit for the standard signup) and session info version (default `'3'`)
 * @returns The `extras` object
 * @example
 * ```typescript
 * const extras = buildEmbeddedSignupExtras({ featureType: 'whatsapp_business_app_onboarding' });
 * ```
 */
export function buildEmbeddedSignupExtras(
  options: { featureType?: WhatsAppEmbeddedSignupFeatureType; sessionInfoVersion?: string } = {},
): WhatsAppEmbeddedSignupExtras {
  return {
    setup: {},
    ...(options.featureType ? { featureType: options.featureType } : {}),
    sessionInfoVersion: options.sessionInfoVersion ?? '3',
  };
}
