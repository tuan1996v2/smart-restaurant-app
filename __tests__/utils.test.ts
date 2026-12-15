import {
  formatCurrency,
  formatDate,
  formatNumber,
  formatRelativeTime,
  maskPhone,
} from '@/utils/formatters';
import {
  isNonEmpty,
  isStrongPassword,
  isValidEmail,
  isValidUrl,
  isValidVNPhone,
} from '@/utils/validators';

describe('formatters', () => {
  it('formats currency and numbers', () => {
    expect(formatCurrency(150000)).toContain('150');
    expect(formatCurrency(150000)).toContain('₫');
    expect(formatNumber(1000000)).toContain('1');
  });

  it('formats dates and relative times', () => {
    const dt = new Date(2026, 11, 4, 9, 5); // 04/12/2026 09:05
    expect(formatDate(dt, 'DD/MM/YYYY')).toBe('04/12/2026');
    expect(formatDate(dt, 'YYYY-MM-DD')).toBe('2026-12-04');
    expect(formatDate(dt, 'DD/MM/YYYY HH:mm')).toBe('04/12/2026 09:05');

    const now = Date.now();
    expect(formatRelativeTime(now - 10_000, now)).toBe('Vừa xong');
    expect(formatRelativeTime(now - 5 * 60_000, now)).toBe('5 phút trước');
    expect(formatRelativeTime(now - 2 * 3_600_000, now)).toBe('2 giờ trước');
  });

  it('masks Vietnamese phone numbers', () => {
    expect(maskPhone('0912345678')).toBe('091***5678');
  });
});

describe('validators', () => {
  it('validates email, VN phone, password, url, and non-empty strings', () => {
    expect(isValidEmail('dev@example.com')).toBe(true);
    expect(isValidEmail('invalid-email')).toBe(false);

    expect(isValidVNPhone('0912345678')).toBe(true);
    expect(isValidVNPhone('+84912345678')).toBe(true);
    expect(isValidVNPhone('0112345678')).toBe(false);

    expect(isStrongPassword('Abcdef12')).toBe(true);
    expect(isStrongPassword('weak')).toBe(false);

    expect(isValidUrl('https://reactnative.dev')).toBe(true);
    expect(isValidUrl('not-a-url')).toBe(false);

    expect(isNonEmpty('hello')).toBe(true);
    expect(isNonEmpty('   ')).toBe(false);
  });
});
