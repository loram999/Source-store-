import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import defaultFirebaseConfig from '../../firebase-applet-config.json';

const VERCEL_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCJIPHXJfwhPs2daKSD1BXUj-NbvmytVIc',
  authDomain: 'rich-stratum-484913-a5.firebaseapp.com',
  projectId: 'rich-stratum-484913-a5',
  storageBucket: 'rich-stratum-484913-a5.firebasestorage.app',
  messagingSenderId: '711417720491',
  appId: '1:711417720491:web:79df82e7e30856e2e611ee',
  firestoreDatabaseId: '(default)',
};

const envProjectId = (import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined)?.trim();
const envApiKey = (import.meta.env.VITE_FIREBASE_API_KEY as string | undefined)?.trim();
const envAppId = (import.meta.env.VITE_FIREBASE_APP_ID as string | undefined)?.trim();
const hasEnvFirebase = Boolean(envProjectId && envApiKey && envAppId);

const isVercelHost =
  typeof window !== 'undefined' &&
  (window.location.hostname.toLowerCase() === 'sscommon.vercel.app' ||
    window.location.hostname.toLowerCase().endsWith('.vercel.app'));

export const isCustomFirebaseProject = hasEnvFirebase || isVercelHost;

const activeFirebaseConfig = hasEnvFirebase
  ? {
      projectId: envProjectId!,
      apiKey: envApiKey!,
      appId: envAppId!,
      authDomain:
        (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined)?.trim() ||
        `${envProjectId}.firebaseapp.com`,
      storageBucket:
        (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined)?.trim() ||
        `${envProjectId}.firebasestorage.app`,
      messagingSenderId:
        (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined)?.trim() || '',
      firestoreDatabaseId:
        (import.meta.env.VITE_FIREBASE_DATABASE_ID as string | undefined)?.trim() || '(default)',
    }
  : isVercelHost
    ? VERCEL_FIREBASE_CONFIG
    : defaultFirebaseConfig;

const app = initializeApp(activeFirebaseConfig);

export const db =
  activeFirebaseConfig.firestoreDatabaseId &&
  activeFirebaseConfig.firestoreDatabaseId !== '(default)'
    ? getFirestore(app, activeFirebaseConfig.firestoreDatabaseId)
    : getFirestore(app);
export const auth = getAuth(app);

export const BOOTSTRAPPED_ADMIN_EMAIL = 'kp7931374@gmail.com';
export const DEFAULT_SELLER_SERVICE_PRICE_KS = 35000;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
