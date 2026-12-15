import { describe, expect, test } from 'bun:test';
import { hasAccess } from '../src/modules/business/business.access.ts';

const now = new Date('2026-12-15T10:00:00Z');

describe('hasAccess', () => {
  test('active with no end date: always allowed', () => {
    expect(hasAccess({ isActive: true, activeUntil: null }, now)).toBe(true);
  });

  test('turned off: refused, whatever the end date', () => {
    expect(hasAccess({ isActive: false, activeUntil: null }, now)).toBe(false);
    expect(hasAccess({ isActive: false, activeUntil: new Date('2030-01-01T00:00:00Z') }, now)).toBe(false);
  });

  test('end date: allowed before it, refused from that moment on', () => {
    expect(hasAccess({ isActive: true, activeUntil: new Date('2026-12-15T10:00:01Z') }, now)).toBe(true);
    expect(hasAccess({ isActive: true, activeUntil: now }, now)).toBe(false);
    expect(hasAccess({ isActive: true, activeUntil: new Date('2026-12-14T00:00:00Z') }, now)).toBe(false);
  });
});
