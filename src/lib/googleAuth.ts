import firebaseConfig from '../../firebase-applet-config.json';

export interface OfficialGoogleUserProfile {
  sub: string;
  email: string;
  email_verified: boolean;
  name?: string;
  picture?: string;
}

interface GoogleTokenResponse {
  access_token?: string;
  expires_in?: number;
  scope?: string;
  token_type?: string;
  error?: string;
  error_description?: string;
}

interface GoogleTokenError {
  type?: string;
  message?: string;
}

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string; hint?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: GoogleTokenResponse) => void;
            error_callback?: (error: GoogleTokenError) => void;
          }) => GoogleTokenClient;
          revoke: (token: string, done: () => void) => void;
        };
        id?: {
          disableAutoSelect?: () => void;
        };
      };
    };
  }
}

const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
const GOOGLE_AUTH_SCOPES = [
  'openid',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
].join(' ');

// Strictly in-memory token cache (never persisted to localStorage or sessionStorage)
let cachedGoogleAccessToken: string | null = null;
let cachedGoogleProfile: OfficialGoogleUserProfile | null = null;
let gisLoadPromise: Promise<void> | null = null;

const VERCEL_GOOGLE_CLIENT_ID =
  '711417720491-dfp2da1d8kv2dmsmhv6ospdhkj5d88js.apps.googleusercontent.com';

export function getGoogleClientId(): string {
  const envClientId = ((import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) || '').trim();
  if (envClientId) return envClientId;

  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname.toLowerCase();
    if (hostname === 'sscommon.vercel.app' || hostname.endsWith('.vercel.app')) {
      return VERCEL_GOOGLE_CLIENT_ID;
    }
  }

  return (firebaseConfig.oAuthClientId || '').trim();
}

export function isUsingCustomGoogleClientId(): boolean {
  const resolved = getGoogleClientId();
  return Boolean(resolved && resolved !== firebaseConfig.oAuthClientId);
}

export function preloadGoogleIdentityServices(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise<void>((resolve, reject) => {
    const start = Date.now();
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SCRIPT_SRC}"]`
    );

    if (!existingScript) {
      const script = document.createElement('script');
      script.src = GIS_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.onerror = () => {
        gisLoadPromise = null;
        reject(new Error('Failed to load Official Google Identity Services script.'));
      };
      document.head.appendChild(script);
    }

    const checkInterval = window.setInterval(() => {
      if (window.google?.accounts?.oauth2) {
        window.clearInterval(checkInterval);
        resolve();
        return;
      }
      if (Date.now() - start > 8000) {
        window.clearInterval(checkInterval);
        gisLoadPromise = null;
        reject(
          new Error(
            'Official Google Identity Services is still loading or blocked by browser settings.'
          )
        );
      }
    }, 50);
  });

  return gisLoadPromise;
}

export async function fetchOfficialGoogleUserInfo(
  accessToken: string
): Promise<OfficialGoogleUserProfile> {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    throw new Error('Could not verify your Google Account profile.');
  }

  const profile = (await res.json()) as Partial<OfficialGoogleUserProfile>;
  if (!profile.email || !profile.sub) {
    throw new Error('Google Account response was missing email identity.');
  }
  if (profile.email_verified !== true) {
    throw new Error('Please use a Google Account with a verified email address.');
  }

  return {
    sub: profile.sub,
    email: profile.email,
    email_verified: true,
    name: profile.name,
    picture: profile.picture,
  };
}

export async function signInWithOfficialGoogle(): Promise<{
  accessToken: string;
  profile: OfficialGoogleUserProfile;
}> {
  const clientId = getGoogleClientId();
  if (!clientId) {
    throw new Error('Google OAuth Client ID is not configured.');
  }

  if (!window.google?.accounts?.oauth2) {
    await preloadGoogleIdentityServices();
  }

  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Official Google Sign-In service is unavailable. Please disable script blockers and retry.');
  }

  const tokenResp = await new Promise<GoogleTokenResponse>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: GOOGLE_AUTH_SCOPES,
      callback: (response) => {
        if (response.error) {
          reject(
            new Error(
              response.error_description ||
                `Google Sign-In failed (${response.error}). Ensure this app origin (${window.location.origin}) is allowed in Google Cloud OAuth Client.`
            )
          );
          return;
        }
        if (!response.access_token) {
          reject(new Error('Google Sign-In did not return an access token.'));
          return;
        }
        resolve(response);
      },
      error_callback: (err) => {
        if (err?.type === 'popup_closed') {
          reject(new Error('Google Sign-In popup was closed before completion.'));
          return;
        }
        if (err?.type === 'popup_failed_to_open') {
          reject(new Error('Popup was blocked by the browser. Please allow popups and click Sign In again.'));
          return;
        }
        reject(new Error(err?.message || 'Google Sign-In failed or was cancelled.'));
      },
    });

    client.requestAccessToken({ prompt: 'select_account' });
  });

  const accessToken = tokenResp.access_token!;
  const profile = await fetchOfficialGoogleUserInfo(accessToken);

  cachedGoogleAccessToken = accessToken;
  cachedGoogleProfile = profile;

  return { accessToken, profile };
}

export function getCachedGoogleProfile(): OfficialGoogleUserProfile | null {
  return cachedGoogleProfile;
}

export function clearGoogleMemorySession(): void {
  cachedGoogleAccessToken = null;
  cachedGoogleProfile = null;
}

export function signOutOfficialGoogle(): void {
  const tokenToRevoke = cachedGoogleAccessToken;
  clearGoogleMemorySession();

  try {
    window.google?.accounts?.id?.disableAutoSelect?.();
    if (tokenToRevoke && window.google?.accounts?.oauth2?.revoke) {
      window.google.accounts.oauth2.revoke(tokenToRevoke, () => {
        // Token revoked
      });
    }
  } catch {
    // Ignore revoke cleanup errors
  }
}
