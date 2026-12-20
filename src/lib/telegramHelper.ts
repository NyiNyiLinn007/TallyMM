/**
 * Safe Telegram support handle / link normalizer.
 * Accepts `@tallymm_bot`, `tallymm_bot`, or `https://t.me/tallymm_bot` and returns
 * a strict `https://t.me/<username>` URL + display handle (rejects javascript:/arbitrary URLs).
 */
const TELEGRAM_USERNAME_RE = /^[A-Za-z0-9_]{3,64}$/;

export interface NormalizedTelegramContact {
  username: string;
  handle: string;
  url: string;
}

export function normalizeTelegramContact(
  raw: string | null | undefined
): NormalizedTelegramContact | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let username = trimmed;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const host = parsed.hostname.toLowerCase();
      if (
        host !== 't.me' &&
        host !== 'telegram.me' &&
        host !== 'www.t.me' &&
        host !== 'www.telegram.me'
      ) {
        return null;
      }
      username = parsed.pathname.replace(/^\/+/, '').split('/')[0] ?? '';
    } catch {
      return null;
    }
  } else {
    username = trimmed.replace(/^@+/, '');
  }

  if (!TELEGRAM_USERNAME_RE.test(username)) {
    return null;
  }

  return {
    username,
    handle: `@${username}`,
    url: `https://t.me/${username}`,
  };
}
