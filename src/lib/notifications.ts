import { syncPreferenceCookie } from './cookies';

export type NotificationChoice = 'undecided' | 'allowed' | 'denied';

const NOTI_CHOICE_STORAGE_KEY = 'ss_notification_choice_v1';
const LAST_SEEN_SOURCE_STORAGE_KEY = 'ss_last_seen_source_ms_v1';

export function isBrowserNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  return window.Notification.permission;
}

export function readNotificationChoice(): NotificationChoice {
  if (typeof window === 'undefined') return 'undecided';

  const browserPerm = getBrowserNotificationPermission();
  if (browserPerm === 'granted') return 'allowed';

  try {
    const saved = window.localStorage.getItem(NOTI_CHOICE_STORAGE_KEY);
    if (saved === 'allowed' || saved === 'denied') {
      if (saved === 'allowed' && browserPerm === 'denied') {
        return 'denied';
      }
      return saved;
    }
  } catch {
    // Ignore storage error
  }

  if (browserPerm === 'denied') return 'denied';
  return 'undecided';
}

export function saveNotificationChoice(choice: 'allowed' | 'denied'): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(NOTI_CHOICE_STORAGE_KEY, choice);
    } catch {
      // Ignore
    }
  }
  syncPreferenceCookie('noti', choice);
}

export async function requestBrowserNotifications(): Promise<'allowed' | 'denied'> {
  if (!isBrowserNotificationSupported()) {
    saveNotificationChoice('allowed');
    return 'allowed';
  }

  try {
    const perm = await window.Notification.requestPermission();
    const resolved: 'allowed' | 'denied' = perm === 'granted' ? 'allowed' : 'denied';
    saveNotificationChoice(resolved);
    return resolved;
  } catch {
    saveNotificationChoice('denied');
    return 'denied';
  }
}

export function sendBrowserPushNotification(
  title: string,
  body: string,
  tag?: string,
  onClick?: () => void
): boolean {
  if (!isBrowserNotificationSupported()) return false;
  if (window.Notification.permission !== 'granted') return false;

  try {
    const iconSvg =
      'data:image/svg+xml,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="2" fill="#333333"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-weight="bold" font-size="16">SS</text></svg>'
      );

    const notification = new window.Notification(title, {
      body,
      icon: iconSvg,
      tag: tag || `ss-noti-${Date.now()}`,
    });

    notification.onclick = () => {
      try {
        window.focus();
        onClick?.();
        notification.close();
      } catch {
        // Ignore
      }
    };
    return true;
  } catch {
    return false;
  }
}

export function readLastSeenSourceMs(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(LAST_SEEN_SOURCE_STORAGE_KEY);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function saveLastSeenSourceMs(ms: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LAST_SEEN_SOURCE_STORAGE_KEY, String(ms));
  } catch {
    // Ignore
  }
}
