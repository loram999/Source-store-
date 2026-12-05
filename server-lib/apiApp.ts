import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PAYGATE_BASE_URL = 'https://paygate-myanmar.vercel.app';
const BOOTSTRAPPED_ADMIN_EMAIL = 'kp7931374@gmail.com';
const MAX_CACHE_ENTRIES = 5000;
const DEPOSIT_TTL_MS = 60 * 60 * 1000;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_VERIFY_FAILURES_PER_TOKEN = 5;

interface FirebaseAppletConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId?: string;
}

const VERCEL_FIREBASE_CONFIG: FirebaseAppletConfig = {
  projectId: 'rich-stratum-484913-a5',
  apiKey: 'AIzaSyCJIPHXJfwhPs2daKSD1BXUj-NbvmytVIc',
  firestoreDatabaseId: '(default)',
};

function loadDefaultFirebaseConfig(): FirebaseAppletConfig {
  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(__dirname, '../firebase-applet-config.json'),
    path.resolve(__dirname, '../../firebase-applet-config.json'),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      const raw = fs.readFileSync(candidate, 'utf8');
      return JSON.parse(raw) as FirebaseAppletConfig;
    }
  }

  return VERCEL_FIREBASE_CONFIG;
}

const defaultFirebaseConfig = loadDefaultFirebaseConfig();

function isVercelRequest(req?: express.Request): boolean {
  if (process.env.VERCEL === '1') return true;
  if (!req) return false;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim()
    .toLowerCase()
    .split(':')[0];
  return host === 'sscommon.vercel.app' || host.endsWith('.vercel.app');
}

function resolveFirebaseConfig(req?: express.Request): FirebaseAppletConfig {
  const projectId = (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    ''
  ).trim();
  const apiKey = (
    process.env.FIREBASE_API_KEY ||
    process.env.VITE_FIREBASE_API_KEY ||
    ''
  ).trim();
  const firestoreDatabaseId =
    (process.env.FIREBASE_DATABASE_ID || process.env.VITE_FIREBASE_DATABASE_ID || '').trim() ||
    '(default)';

  if (projectId && apiKey) {
    return { projectId, apiKey, firestoreDatabaseId };
  }

  if (isVercelRequest(req)) {
    return VERCEL_FIREBASE_CONFIG;
  }

  return defaultFirebaseConfig;
}

interface VerifiedCaller {
  uid: string;
  email: string;
  idToken: string;
}

interface PendingDepositSession {
  uid: string;
  amount: number;
  createdAtMs: number;
}

const pendingDeposits = new Map<string, PendingDepositSession>();
const usedAuthTokens = new Set<string>();
const usedTrxIds = new Set<string>();
const disbursedWithdrawals = new Set<string>();
const verifyFailCounts = new Map<string, number>();
const rateLimitBuckets = new Map<string, number[]>();

function setBounded<K, V>(map: Map<K, V>, key: K, value: V): void {
  if (map.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = map.keys().next().value;
    if (oldestKey !== undefined) {
      map.delete(oldestKey);
    }
  }
  map.set(key, value);
}

function addBounded<T>(set: Set<T>, value: T): void {
  if (set.size >= MAX_CACHE_ENTRIES) {
    const oldest = set.values().next().value;
    if (oldest !== undefined) {
      set.delete(oldest);
    }
  }
  set.add(value);
}

function pruneExpiredDeposits(): void {
  const cutoff = Date.now() - DEPOSIT_TTL_MS;
  for (const [token, session] of pendingDeposits.entries()) {
    if (session.createdAtMs < cutoff) {
      pendingDeposits.delete(token);
      verifyFailCounts.delete(token);
    }
  }
}

function checkRateLimit(bucketKey: string, maxRequests: number, windowMs = RATE_WINDOW_MS): void {
  const now = Date.now();
  const windowStart = now - windowMs;
  const existing = rateLimitBuckets.get(bucketKey) || [];
  const active = existing.filter((ts) => ts > windowStart);

  if (active.length >= maxRequests) {
    throw Object.assign(
      new Error('Too many payment requests in a short window. Please wait a few minutes and try again.'),
      { statusCode: 429 }
    );
  }

  active.push(now);
  setBounded(rateLimitBuckets, bucketKey, active);
}

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const raw = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
      ? forwarded.split(',')[0]
      : req.socket?.remoteAddress || 'unknown';
  return String(raw || 'unknown').trim().slice(0, 64);
}

function assertJsonAndSameOrigin(req: express.Request): void {
  const contentType = String(req.headers['content-type'] || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    throw Object.assign(new Error('Content-Type must be application/json.'), {
      statusCode: 415,
    });
  }

  const originHeader = req.headers.origin;
  const rawHost = String(req.headers.host || '').split(',')[0].trim();
  const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
  const allowedHosts = new Set([rawHost, forwardedHost].filter(Boolean));

  if (typeof originHeader === 'string' && originHeader && allowedHosts.size > 0) {
    try {
      const parsedOrigin = new URL(originHeader);
      if (!allowedHosts.has(parsedOrigin.host)) {
        throw Object.assign(new Error('Cross-origin payment requests are blocked.'), {
          statusCode: 403,
        });
      }
    } catch (err) {
      if ((err as { statusCode?: number }).statusCode === 403) throw err;
      throw Object.assign(new Error('Invalid request origin.'), { statusCode: 403 });
    }
  }
}

function sanitizeHttpError(err: unknown, fallbackMessage: string): { status: number; message: string } {
  const status = (err as { statusCode?: number }).statusCode || 500;
  if (status === 500) {
    return { status: 500, message: fallbackMessage };
  }
  const message = err instanceof Error && err.message ? err.message : fallbackMessage;
  return { status, message };
}

function extractBearerToken(authHeader: string | undefined): string {
  if (!authHeader || typeof authHeader !== 'string') return '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

async function verifyFirebaseCaller(
  authHeader: string | undefined,
  req?: express.Request
): Promise<VerifiedCaller> {
  const idToken = extractBearerToken(authHeader);
  if (!idToken) {
    throw Object.assign(new Error('Authentication required. Please sign in with Google.'), {
      statusCode: 401,
    });
  }

  const fbConfig = resolveFirebaseConfig(req);
  const lookupRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(fbConfig.apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
      signal: AbortSignal.timeout(10000),
    }
  );

  if (!lookupRes.ok) {
    throw Object.assign(new Error('Invalid or expired authentication session.'), {
      statusCode: 401,
    });
  }

  const lookupJson = (await lookupRes.json()) as {
    users?: Array<{
      localId?: string;
      email?: string;
      emailVerified?: boolean;
      disabled?: boolean;
    }>;
  };
  const userInfo = lookupJson.users?.[0];
  if (!userInfo?.localId || !userInfo.emailVerified || userInfo.disabled === true) {
    throw Object.assign(new Error('Verified active Google account required.'), {
      statusCode: 403,
    });
  }

  return {
    uid: userInfo.localId,
    email: userInfo.email || '',
    idToken,
  };
}

interface FirestoreRestDoc {
  fields?: Record<
    string,
    {
      stringValue?: string;
      integerValue?: string;
      doubleValue?: number;
      booleanValue?: boolean;
    }
  >;
}

async function fetchFirestoreDocAsCaller(
  docPath: string,
  idToken: string,
  req?: express.Request
): Promise<FirestoreRestDoc | null> {
  const fbConfig = resolveFirebaseConfig(req);
  const dbId = fbConfig.firestoreDatabaseId || '(default)';
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(fbConfig.projectId)}/databases/${encodeURIComponent(dbId)}/documents/${docPath}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
    signal: AbortSignal.timeout(10000),
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw Object.assign(new Error('Unable to verify Firestore record authorization.'), {
      statusCode: res.status === 403 ? 403 : 502,
    });
  }
  return (await res.json()) as FirestoreRestDoc;
}

function getStringField(doc: FirestoreRestDoc | null, key: string): string {
  return doc?.fields?.[key]?.stringValue ?? '';
}

function getNumberField(doc: FirestoreRestDoc | null, key: string): number {
  const field = doc?.fields?.[key];
  if (!field) return 0;
  if (typeof field.doubleValue === 'number') return field.doubleValue;
  if (typeof field.integerValue === 'string') return Number(field.integerValue) || 0;
  return 0;
}

function getBooleanField(doc: FirestoreRestDoc | null, key: string): boolean {
  return Boolean(doc?.fields?.[key]?.booleanValue);
}

async function isAdminCaller(caller: VerifiedCaller, req?: express.Request): Promise<boolean> {
  if (caller.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const adminDoc = await fetchFirestoreDocAsCaller(`admins/${caller.uid}`, caller.idToken, req);
  return Boolean(adminDoc);
}

function getPayGateApiKey(): string {
  const key = process.env.PAYGATE_API_KEY?.trim() || '';
  if (!key) {
    throw Object.assign(
      new Error('PayGate API key is not configured on the server. Add PAYGATE_API_KEY in environment variables.'),
      { statusCode: 503 }
    );
  }
  return key;
}

async function callPayGate(
  endpoint: '/api/v1/deposit' | '/api/v1/verify' | '/api/v1/withdraw',
  payload: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const res = await fetch(`${PAYGATE_BASE_URL}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  });

  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    json = { message: 'Unexpected response format from Wave PayGate gateway.' };
  }

  if (!res.ok) {
    const message =
      typeof json.message === 'string' && json.message
        ? json.message.slice(0, 200)
        : `PayGate gateway returned HTTP ${res.status}.`;
    throw Object.assign(new Error(message), {
      statusCode: res.status >= 400 && res.status < 500 ? res.status : 502,
    });
  }

  return json;
}

export function createApiApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers compatible with iframe preview & Google OAuth popups
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      paygateConfigured: Boolean(process.env.PAYGATE_API_KEY?.trim()),
    });
  });

  // 1. Initiate Wave Pay SSC Deposit
  app.post('/api/paygate/deposit', async (req, res) => {
    try {
      assertJsonAndSameOrigin(req);
      const clientIp = getClientIp(req);
      checkRateLimit(`ip:deposit:${clientIp}`, 20);

      const caller = await verifyFirebaseCaller(req.headers.authorization, req);
      checkRateLimit(`uid:deposit:${caller.uid}`, 10);

      const apiKey = getPayGateApiKey();
      const rawAmount = Number(req.body?.amount);
      const amount = Math.round(rawAmount);

      if (!Number.isFinite(rawAmount) || amount < 1000 || amount > 100000000) {
        res.status(400).json({ message: 'Deposit amount must be between 1,000 and 100,000,000 SSC.' });
        return;
      }

      const data = await callPayGate('/api/v1/deposit', {
        api_key: apiKey,
        provider: 'wave',
        amount,
      });

      const authToken = String(data.auth_token || '').trim();
      const phoneNumber = String(data.phone_number || '').trim();
      const safeAmount = Number(data.amount) > 0 ? Math.round(Number(data.amount)) : amount;
      if (!authToken || !phoneNumber) {
        res.status(502).json({ message: 'PayGate did not return valid Wave deposit account details.' });
        return;
      }

      pruneExpiredDeposits();
      setBounded(pendingDeposits, authToken, {
        uid: caller.uid,
        amount: safeAmount,
        createdAtMs: Date.now(),
      });

      res.json({
        provider: String(data.provider || 'wave'),
        auth_token: authToken,
        phone_number: phoneNumber,
        account_name: String(data.account_name || 'Wave Pay'),
        amount: safeAmount,
      });
    } catch (err) {
      const { status, message } = sanitizeHttpError(err, 'Unable to start Wave Pay deposit.');
      res.status(status).json({ message });
    }
  });

  // 2. Verify Wave Pay SSC Deposit
  app.post('/api/paygate/verify', async (req, res) => {
    let lockedToken = '';
    try {
      assertJsonAndSameOrigin(req);
      const clientIp = getClientIp(req);
      checkRateLimit(`ip:verify:${clientIp}`, 24);

      const caller = await verifyFirebaseCaller(req.headers.authorization, req);
      checkRateLimit(`uid:verify:${caller.uid}`, 12);

      const authToken = typeof req.body?.auth_token === 'string' ? req.body.auth_token.trim() : '';
      lockedToken = authToken;
      const rawCode =
        typeof req.body?.transaction_code === 'string'
          ? req.body.transaction_code.trim()
          : typeof req.body?.last5_digits === 'string'
            ? req.body.last5_digits.trim()
            : '';

      if (!authToken || authToken.length > 256) {
        res.status(400).json({ message: 'Missing or invalid deposit session token.' });
        return;
      }
      if (!/^[a-zA-Z0-9._\-]{4,80}$/.test(rawCode)) {
        res.status(400).json({ message: 'Enter a valid Wave Pay last 5 digits or transaction ID.' });
        return;
      }
      if (usedAuthTokens.has(authToken)) {
        res.status(409).json({ message: 'This Wave Pay deposit session has already been verified.' });
        return;
      }
      if ((verifyFailCounts.get(authToken) || 0) >= MAX_VERIFY_FAILURES_PER_TOKEN) {
        res.status(429).json({
          message: 'Too many failed verification attempts for this session. Please generate a new Wave deposit session.',
        });
        return;
      }

      const pending = pendingDeposits.get(authToken);
      if (pending && pending.uid !== caller.uid) {
        res.status(403).json({ message: 'This deposit session belongs to another user account.' });
        return;
      }

      const verifyPayload =
        rawCode.length <= 6
          ? { auth_token: authToken, last5_digits: rawCode }
          : { auth_token: authToken, trx_id: rawCode };

      const data = await callPayGate('/api/v1/verify', verifyPayload);
      const trxId = String(data.trx_id || rawCode).trim();
      const verifiedAmount = Math.round(Number(data.amount) || pending?.amount || 0);
      if (verifiedAmount < 1000 || verifiedAmount > 100000000) {
        res.status(400).json({ message: 'Verified deposit amount is outside the allowed SSC range.' });
        return;
      }
      if (trxId && usedTrxIds.has(trxId)) {
        res.status(409).json({ message: 'This Wave Pay transaction ID has already been redeemed.' });
        return;
      }

      addBounded(usedAuthTokens, authToken);
      if (trxId) {
        addBounded(usedTrxIds, trxId);
      }
      pendingDeposits.delete(authToken);
      verifyFailCounts.delete(authToken);

      res.json({
        verified: true,
        provider: String(data.provider || 'wave'),
        amount: verifiedAmount,
        trx_id: trxId,
      });
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode || 500;
      if (lockedToken && status >= 400 && status < 500 && status !== 429 && status !== 409 && status !== 401 && status !== 403) {
        const nextFails = (verifyFailCounts.get(lockedToken) || 0) + 1;
        setBounded(verifyFailCounts, lockedToken, nextFails);
        if (nextFails >= MAX_VERIFY_FAILURES_PER_TOKEN) {
          pendingDeposits.delete(lockedToken);
        }
      }
      const safe = sanitizeHttpError(err, 'Unable to verify Wave Pay transaction.');
      res.status(safe.status).json({ message: safe.message });
    }
  });

  // 3. Disburse Seller SSC Withdrawal via Wave Pay
  app.post('/api/paygate/withdraw', async (req, res) => {
    try {
      assertJsonAndSameOrigin(req);
      const clientIp = getClientIp(req);
      checkRateLimit(`ip:withdraw:${clientIp}`, 12);

      const caller = await verifyFirebaseCaller(req.headers.authorization, req);
      checkRateLimit(`uid:withdraw:${caller.uid}`, 6);

      const apiKey = getPayGateApiKey();

      const withdrawalId =
        typeof req.body?.withdrawalId === 'string' ? req.body.withdrawalId.trim() : '';
      const receiverPhone =
        typeof req.body?.receiver_phone === 'string' ? req.body.receiver_phone.trim() : '';
      const rawAmount = Number(req.body?.amount);
      const amount = Math.round(rawAmount);

      if (!/^[a-zA-Z0-9_-]{1,128}$/.test(withdrawalId)) {
        res.status(400).json({ message: 'Invalid withdrawal reference ID.' });
        return;
      }
      if (!Number.isFinite(rawAmount) || amount < 1000 || amount > 100000000) {
        res.status(400).json({ message: 'Withdrawal amount must be at least 1,000 MMK.' });
        return;
      }
      if (!/^[0-9+\-\s]{6,25}$/.test(receiverPhone)) {
        res.status(400).json({ message: 'Please enter a valid Wave Pay receiver phone number.' });
        return;
      }
      if (disbursedWithdrawals.has(withdrawalId)) {
        res.status(409).json({ message: 'This withdrawal request has already been disbursed.' });
        return;
      }

      // Authorize against the persisted Firestore withdrawal record (written atomically with balance debit)
      const withdrawalDoc = await fetchFirestoreDocAsCaller(
        `coinWithdrawals/${withdrawalId}`,
        caller.idToken,
        req
      );
      if (!withdrawalDoc) {
        res.status(404).json({ message: 'Withdrawal request record not found.' });
        return;
      }

      const ownerUid = getStringField(withdrawalDoc, 'userId');
      const docStatus = getStringField(withdrawalDoc, 'status');
      const docMethod = getStringField(withdrawalDoc, 'paymentMethod');
      const docAmount = getNumberField(withdrawalDoc, 'amountSSC');
      const docAccountNumber = getStringField(withdrawalDoc, 'accountNumber').trim();

      const callerIsAdmin = await isAdminCaller(caller, req);
      if (ownerUid !== caller.uid && !callerIsAdmin) {
        res.status(403).json({ message: 'Unauthorized to disburse this withdrawal request.' });
        return;
      }

      if (ownerUid === caller.uid && !callerIsAdmin) {
        const userDoc = await fetchFirestoreDocAsCaller(
          `users/${caller.uid}`,
          caller.idToken,
          req
        );
        const isSeller = getBooleanField(userDoc, 'isSeller');
        const sellerStatus = getStringField(userDoc, 'sellerStatus');
        if (!isSeller || sellerStatus !== 'active') {
          res.status(403).json({ message: 'Active Seller Service membership required.' });
          return;
        }
      }

      if (docStatus !== 'pending') {
        res.status(409).json({ message: 'This withdrawal request is no longer pending.' });
        return;
      }
      if (docMethod !== 'WavePay') {
        res.status(400).json({ message: 'PayGate Wave disbursement only supports WavePay withdrawals.' });
        return;
      }
      if (docAmount !== amount || docAccountNumber !== receiverPhone) {
        res.status(400).json({ message: 'Withdrawal amount or receiver phone does not match the recorded request.' });
        return;
      }

      const data = await callPayGate('/api/v1/withdraw', {
        api_key: apiKey,
        provider: 'wave',
        amount,
        receiver_phone: receiverPhone,
      });

      addBounded(disbursedWithdrawals, withdrawalId);

      res.json({
        provider: String(data.provider || 'wave'),
        receiver_name: String(data.receiver_name || ''),
        receiver: String(data.receiver || receiverPhone),
        trx_id: String(data.trx_id || ''),
        disbursed_from: String(data.disbursed_from || ''),
      });
    } catch (err) {
      const { status, message } = sanitizeHttpError(err, 'Unable to process Wave Pay withdrawal.');
      res.status(status).json({ message });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ message: 'API endpoint not found.' });
  });

  return app;
}
