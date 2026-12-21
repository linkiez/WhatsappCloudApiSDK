import {
  WHATSAPP_GRAPH_API_DEFAULT_VERSION,
  WHATSAPP_GRAPH_API_EXPIRY,
  getGraphApiVersionStatus,
} from './graphApiVersion';

describe('graphApiVersion', () => {
  const now = new Date('2026-12-21T12:00:00.000Z');

  it('exposes v27.0 as the default version', () => {
    expect(WHATSAPP_GRAPH_API_DEFAULT_VERSION).toBe('v27.0');
  });

  it('keeps the known expiry calendar', () => {
    expect(WHATSAPP_GRAPH_API_EXPIRY['v20.0']).toBe('2026-09-24');
    expect(WHATSAPP_GRAPH_API_EXPIRY['v21.0']).toBe('2027-01-21');
    expect(WHATSAPP_GRAPH_API_EXPIRY['v23.0']).toBe('2027-10-08');
  });

  it('reports an expired version', () => {
    expect(getGraphApiVersionStatus('v20.0', now)).toEqual({
      version: 'v20.0',
      expiresAt: '2026-09-24',
      expired: true,
      daysUntilExpiry: -88,
    });
  });

  it('reports days until expiry for a version about to expire', () => {
    const status = getGraphApiVersionStatus('v21.0', now);
    expect(status.expired).toBe(false);
    expect(status.expiresAt).toBe('2027-01-21');
    expect(status.daysUntilExpiry).toBe(31);
  });

  it('treats the expiry day itself as expired', () => {
    const status = getGraphApiVersionStatus('v21.0', new Date('2027-01-21T00:00:00.000Z'));
    expect(status.expired).toBe(true);
    expect(status.daysUntilExpiry).toBe(0);
  });

  it('reports unknown expiry for versions without a known date', () => {
    expect(getGraphApiVersionStatus('v27.0', now)).toEqual({
      version: 'v27.0',
      expiresAt: null,
      expired: false,
      daysUntilExpiry: null,
    });
  });

  it('normalizes a version given without the "v" prefix', () => {
    expect(getGraphApiVersionStatus('21.0', now).version).toBe('v21.0');
  });
});
