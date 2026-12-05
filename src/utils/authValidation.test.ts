import { describe, it, expect } from 'vitest';
import {
  validateEmail,
  validatePassword,
  doPasswordsMatch,
} from './authValidation';
import {
  HISTORY_TTL_MS,
  createExpiryTimestamp,
  filterActiveHistory,
  type CloudHistoryItem,
} from './historyRetention';

describe('authValidation', () => {
  it('validates email format cleanly', () => {
    expect(validateEmail('user@example.com')).toBeNull();
    expect(validateEmail('')).toMatch(/required/i);
    expect(validateEmail('invalid-email')).toMatch(/valid email/i);
    expect(validateEmail('user@domain')).toMatch(/valid email/i);
  });

  it('enforces all password complexity rules', () => {
    expect(validatePassword('Calc@2026').isValid).toBe(true);

    expect(validatePassword('Ca@1').checks.minLength).toBe(false);
    expect(validatePassword('calc@2026').checks.hasUppercase).toBe(false);
    expect(validatePassword('CALC@2026').checks.hasLowercase).toBe(false);
    expect(validatePassword('Calc2026').checks.hasSymbol).toBe(false);
    expect(validatePassword('Calc 2026').checks.hasSymbol).toBe(false);
  });

  it('compares passwords case-sensitively', () => {
    expect(doPasswordsMatch('Calc@2026', 'Calc@2026')).toBe(true);
    expect(doPasswordsMatch('Calc@2026', 'calc@2026')).toBe(false);
  });
});

describe('historyRetention', () => {
  it('keeps only calculations created within the last 24 hours', () => {
    const now = 1_700_000_000_000;
    const recentCreated = now - 60 * 60 * 1000; // 1 hour ago
    const expiredCreated = now - HISTORY_TTL_MS - 1000; // over 24 hours ago

    const items: CloudHistoryItem[] = [
      {
        id: 'recent',
        expression: '2+2',
        result: '4',
        timestamp: recentCreated,
        expiresAt: createExpiryTimestamp(recentCreated),
      },
      {
        id: 'expired',
        expression: '9+9',
        result: '18',
        timestamp: expiredCreated,
        expiresAt: createExpiryTimestamp(expiredCreated),
      },
    ];

    const active = filterActiveHistory(items, now);
    expect(active).toHaveLength(1);
    expect(active[0].id).toBe('recent');
  });
});
