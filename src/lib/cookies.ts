export interface CookieConsentState {
  essential: true;
  preferences: boolean;
  analytics: boolean;
  decidedAt: string;
}

const CONSENT_STORAGE_KEY = 'ss_cookie_consent_v1';
const CONSENT_COOKIE_NAME = 'ss_cookie_consent';
const ANALYTICS_COOKIE_NAME = 'ss_analytics_enabled';
const PREF_LANG_COOKIE_NAME = 'ss_lang';
const PREF_NOTI_COOKIE_NAME = 'ss_noti_pref';

function buildCookieAttributes(maxAgeSeconds = 31536000): string {
  const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';
  // SameSite=None; Secure allows cookies inside HTTPS preview iframes when allowed by browser;
  // falls back to SameSite=Lax on plain HTTP localhost.
  const sameSite = isHttps ? 'SameSite=None; Secure' : 'SameSite=Lax';
  return `path=/; max-age=${maxAgeSeconds}; ${sameSite}`;
}

export function setBrowserCookie(name: string, value: string, maxAgeSeconds = 31536000): void {
  if (typeof document === 'undefined') return;
  try {
    document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; ${buildCookieAttributes(maxAgeSeconds)}`;
  } catch {
    // Ignore environments restricting document.cookie
  }
}

export function getBrowserCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  try {
    const encodedName = `${encodeURIComponent(name)}=`;
    const parts = document.cookie.split(';');
    for (const rawPart of parts) {
      const part = rawPart.trim();
      if (part.startsWith(encodedName)) {
        return decodeURIComponent(part.slice(encodedName.length));
      }
    }
  } catch {
    // Ignore
  }
  return null;
}

export function deleteBrowserCookie(name: string): void {
  if (typeof document === 'undefined') return;
  try {
    const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';
    const sameSite = isHttps ? 'SameSite=None; Secure' : 'SameSite=Lax';
    document.cookie = `${encodeURIComponent(name)}=; path=/; max-age=0; ${sameSite}`;
  } catch {
    // Ignore
  }
}

export function readCookieConsent(): CookieConsentState | null {
  if (typeof window === 'undefined') return null;

  try {
    const fromCookie = getBrowserCookie(CONSENT_COOKIE_NAME);
    const raw = fromCookie || window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentState>;
    if (typeof parsed.preferences === 'boolean' && typeof parsed.analytics === 'boolean') {
      return {
        essential: true,
        preferences: parsed.preferences,
        analytics: parsed.analytics,
        decidedAt: typeof parsed.decidedAt === 'string' ? parsed.decidedAt : new Date().toISOString(),
      };
    }
  } catch {
    return null;
  }
  return null;
}

export function saveCookieConsent(preferences: boolean, analytics: boolean): CookieConsentState {
  const next: CookieConsentState = {
    essential: true,
    preferences,
    analytics,
    decidedAt: new Date().toISOString(),
  };

  const serialized = JSON.stringify(next);
  setBrowserCookie(CONSENT_COOKIE_NAME, serialized);

  if (analytics) {
    setBrowserCookie(ANALYTICS_COOKIE_NAME, '1');
  } else {
    deleteBrowserCookie(ANALYTICS_COOKIE_NAME);
  }

  if (!preferences) {
    deleteBrowserCookie(PREF_LANG_COOKIE_NAME);
    deleteBrowserCookie(PREF_NOTI_COOKIE_NAME);
  }

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota errors
    }
  }

  return next;
}

export function syncPreferenceCookie(name: 'lang' | 'noti', value: string): void {
  const consent = readCookieConsent();
  if (!consent || !consent.preferences) return;
  setBrowserCookie(name === 'lang' ? PREF_LANG_COOKIE_NAME : PREF_NOTI_COOKIE_NAME, value);
}
