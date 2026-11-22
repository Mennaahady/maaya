import { describe, expect, it } from 'vitest';
import { getRemotePoaGuidance } from './remote-poa';

describe('remote power of attorney guidance source boundaries', () => {
  it('returns only the documented citizen cases workflow', () => {
    const result = getRemotePoaGuidance({ citizen: true, poaType: 'cases' });
    expect(result.status).toBe('supported');
    if (result.status === 'supported') {
      expect(result.steps).toHaveLength(4);
      expect(result.source.url).toContain('mcit.gov.eg');
      expect(result.source.checkedAt).toBe('22 November 2026');
    }
  });

  it('abstains for another type or a non-citizen', () => {
    expect(getRemotePoaGuidance({ citizen: true, poaType: 'other' }).status).toBe('limited');
    expect(getRemotePoaGuidance({ citizen: false, poaType: 'cases' }).status).toBe('limited');
  });
});
