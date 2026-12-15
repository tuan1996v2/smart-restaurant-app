import * as ExpoClipboard from 'expo-clipboard';
import { REDACTED_PLACEHOLDER } from './utils/redact';

interface ClipboardModule {
  setString?: (text: string) => void;
}

const getTurboModule = (name: string): ClipboardModule | null => {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const RN = require('react-native');
    return (RN?.TurboModuleRegistry?.get?.(name) as ClipboardModule | null) ?? null;
  } catch {
    return null;
  }
};

/**
 * Copies text to clipboard prioritizing `expo-clipboard` (`setStringAsync`),
 * with fallback to React Native TurboModule `Clipboard` and Web `navigator.clipboard`.
 */
export const copyToClipboard = async (text: string): Promise<boolean> => {
  if (!text) {
    return false;
  }

  try {
    if (typeof ExpoClipboard.setStringAsync === 'function') {
      const copied = await ExpoClipboard.setStringAsync(text);
      if (copied) {
        return true;
      }
    }
  } catch {
    // Fallback to next strategy
  }

  const clipboardModule = getTurboModule('Clipboard');
  if (clipboardModule && typeof clipboardModule.setString === 'function') {
    try {
      clipboardModule.setString(text);
      return true;
    } catch {
      // Try next strategy
    }
  }

  try {
    const webClipboard = (
      globalThis as {
        navigator?: {
          clipboard?: { writeText?: (t: string) => Promise<void> };
        };
      }
    ).navigator?.clipboard;
    if (webClipboard && typeof webClipboard.writeText === 'function') {
      await webClipboard.writeText(text);
      return true;
    }
  } catch {
    // Ignore
  }

  return false;
};

export const extractAuthToken = (headers?: Record<string, string>): string | null => {
  if (!headers) {
    return null;
  }

  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === 'authorization' && typeof value === 'string') {
      const cleaned = value
        .trim()
        .replace(/^Bearer\s+/i, '')
        .trim();
      if (!cleaned || cleaned === REDACTED_PLACEHOLDER) {
        return null;
      }
      return cleaned;
    }
  }

  return null;
};
