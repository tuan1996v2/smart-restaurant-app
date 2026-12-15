export const REGEX = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  VN_PHONE: /^(?:\+84|84|0)(?:3|5|7|8|9)\d{8}$/,
  STRONG_PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/,
  URL: /^https?:\/\/[^\s/$.?#].[^\s]*$/i,
} as const;

export const isNonEmpty = (value?: string | null): boolean =>
  typeof value === 'string' && value.trim().length > 0;

export const isValidEmail = (email: string): boolean => REGEX.EMAIL.test(email.trim());

export const isValidVNPhone = (phone: string): boolean =>
  REGEX.VN_PHONE.test(phone.replace(/[\s.-]/g, ''));

export const isStrongPassword = (password: string): boolean => REGEX.STRONG_PASSWORD.test(password);

export const isValidUrl = (url: string): boolean => REGEX.URL.test(url.trim());
