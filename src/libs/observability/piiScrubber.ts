const SENSITIVE_KEY_PATTERN =
  /pass(word)?|token|auth(orization)?|secret|api[-_]?key|cookie|credit[-_]?card|cvv|otp|pin/i;

const BEARER_PATTERN = /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi;
const MAX_STRING_LENGTH = 300;
const REDACTED = '[REDACTED]';

export const scrubString = (value: string): string => {
  const masked = value.replace(BEARER_PATTERN, `Bearer ${REDACTED}`);
  if (masked.length > MAX_STRING_LENGTH) {
    return `${masked.slice(0, MAX_STRING_LENGTH)}...`;
  }
  return masked;
};

const sanitizeValue = (
  value: unknown,
  depth: number,
  maxDepth: number,
  seen: WeakSet<object>,
): unknown => {
  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === 'string') {
    return scrubString(value);
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }

  if (value instanceof Error) {
    return {
      name: value.name,
      message: scrubString(value.message),
      stack: value.stack ? scrubString(value.stack) : undefined,
    };
  }

  if (typeof value !== 'object') {
    return String(value);
  }

  if (seen.has(value)) {
    return '[Circular]';
  }

  if (depth >= maxDepth) {
    return '[MaxDepth]';
  }

  seen.add(value);

  if (Array.isArray(value)) {
    return value.slice(0, 20).map(item => sanitizeValue(item, depth + 1, maxDepth, seen));
  }

  const output: Record<string, unknown> = {};
  const entries = Object.entries(value as Record<string, unknown>);
  for (const [key, itemValue] of entries) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      output[key] = REDACTED;
    } else {
      output[key] = sanitizeValue(itemValue, depth + 1, maxDepth, seen);
    }
  }
  return output;
};

export const scrubSensitiveData = (value: unknown, maxDepth = 4): unknown =>
  sanitizeValue(value, 0, maxDepth, new WeakSet<object>());

export const scrubRecord = (
  data?: Record<string, unknown>,
): Record<string, unknown> | undefined => {
  if (!data) {
    return undefined;
  }
  const scrubbed = scrubSensitiveData(data);
  if (scrubbed && typeof scrubbed === 'object' && !Array.isArray(scrubbed)) {
    return scrubbed as Record<string, unknown>;
  }
  return undefined;
};
