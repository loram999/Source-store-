import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  handleFirestoreError,
} from '../lib/firebase';
import {
  clearGoogleMemorySession,
  isUsingCustomGoogleClientId,
  preloadGoogleIdentityServices,
  signInWithOfficialGoogle,
  signOutOfficialGoogle,
} from '../lib/googleAuth';
import {
  computeEffectivePriceSSC,
  computeSha256Hex,
  createDocId,
  downloadBase64File,
  downloadTextFile,
  generateLicenseKey,
  textToBase64,
} from '../lib/format';
import {
  DEFAULT_STORE_SETTINGS,
  purgeDemoSeedSources,
  seedInitialStoreData,
} from '../lib/seedData';
import {
  getReadableErrorMessage,
  isSafeHttpsUrl,
  sanitizeHttpsUrl,
  sanitizePreviewImageUrl,
} from '../lib/security';
import { isGalleryImageDocument } from '../lib/gallery';
import {
  readCookieConsent,
  saveCookieConsent,
  syncPreferenceCookie,
  type CookieConsentState,
} from '../lib/cookies';
import {
  readLastSeenSourceMs,
  readNotificationChoice,
  requestBrowserNotifications,
  saveLastSeenSourceMs,
  saveNotificationChoice,
  sendBrowserPushNotification,
  type NotificationChoice,
} from '../lib/notifications';
import {
  initiatePayGateWaveDeposit,
  verifyPayGateWaveDeposit,
  withdrawPayGateWavePayout,
  type WaveDepositSession,
} from '../lib/paygate';
import { TRANSLATIONS, type LanguageCode, type Translations } from '../lib/i18n';
import type {
  AdminRecord,
  CoinTopUp,
  CoinWithdrawal,
  Entitlement,
  SellerProfile,
  SellerServiceOrder,
  SourceDocument,
  SourceNotificationItem,
  SourceOrder,
  SourcePayload,
  SourceProduct,
  StoreDocument,
  StoreSettings,
  UserProfile,
  VerificationStatus,
} from '../types';

export interface NewSourceInput {
  id?: string;
  title: string;
  category: SourceProduct['category'];
  tagline: string;
  description: string;
  priceKs: number;
  discountPercent: number;
  version: string;
  techStack: string[];
  licenseType: SourceProduct['licenseType'];
  isNew: boolean;
  published: boolean;
  previewImageUrl: string;
  livePreviewUrl: string;
  previewNotes: string;
  sourceFileName: string;
  sourceFileSizeBytes: number;
  sourceFileType: string;
  sourceDeliveryMode: 'inline' | 'url';
  contentBase64: string;
  externalDownloadUrl: string;
  documents: {
    id?: string;
    title: string;
    docType: SourceDocument['docType'];
    summary: string;
    contentMarkdown: string;
    attachmentName: string;
    attachmentBase64: string;
    isPublicPreview: boolean;
  }[];
}

export interface ConfirmDetailItem {
  label: string;
  value: string;
}

export interface ConfirmRequest {
  title: string;
  message: string;
  details?: ConfirmDetailItem[];
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger';
}

interface StoreContextValue {
  authReady: boolean;
  user: User | null;
  userProfile: UserProfile | null;
  coinBalanceSSC: number;
  isAdmin: boolean;
  isActiveSeller: boolean;
  settings: StoreSettings;
  sources: SourceProduct[];
  allAdminSources: SourceProduct[];
  mySellerSources: SourceProduct[];
  storeDocuments: StoreDocument[];
  allAdminStoreDocuments: StoreDocument[];
  entitlements: Entitlement[];
  myOrders: SourceOrder[];
  mySellerSales: SourceOrder[];
  allAdminOrders: SourceOrder[];
  mySellerOrders: SellerServiceOrder[];
  allAdminSellerOrders: SellerServiceOrder[];
  allAdminSellers: SellerProfile[];
  myCoinTopUps: CoinTopUp[];
  allAdminCoinTopUps: CoinTopUp[];
  myCoinWithdrawals: CoinWithdrawal[];
  allAdminCoinWithdrawals: CoinWithdrawal[];
  adminRecords: AdminRecord[];
  bagIds: string[];
  isBagOpen: boolean;
  setIsBagOpen: (open: boolean) => void;
  isWalletOpen: boolean;
  setIsWalletOpen: (open: boolean) => void;
  addToBag: (sourceId: string) => void;
  removeFromBag: (sourceId: string) => void;
  clearBag: () => void;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  hasEntitlement: (sourceId: string) => boolean;
  getEntitlement: (sourceId: string) => Entitlement | undefined;
  purchaseSources: (sourceIds: string[]) => Promise<void>;
  purchaseSellerService: (studioName: string) => Promise<'completed' | 'pending'>;
  initiateWaveDeposit: (amountSSC: number) => Promise<WaveDepositSession>;
  verifyWaveDeposit: (
    authToken: string,
    expectedAmountSSC: number,
    transactionCode: string
  ) => Promise<{ creditedImmediately: boolean; amountSSC: number; trxId: string }>;
  reviewCoinTopUp: (topUp: CoinTopUp, status: 'approved' | 'rejected') => Promise<void>;
  requestCoinWithdrawal: (
    amountSSC: number,
    accountNumber: string,
    accountName: string
  ) => Promise<void>;
  disburseWithdrawalViaPayGate: (withdrawal: CoinWithdrawal) => Promise<void>;
  reviewCoinWithdrawal: (
    withdrawal: CoinWithdrawal,
    status: 'paid' | 'rejected',
    payoutReference?: string
  ) => Promise<void>;
  adjustUserCoinBalance: (uid: string, amountSSC: number) => Promise<void>;
  saveSourcePackage: (input: NewSourceInput) => Promise<string>;
  updateSourceQuick: (sourceId: string, patch: Partial<SourceProduct>) => Promise<void>;
  setSourceVerification: (sourceId: string, status: VerificationStatus) => Promise<void>;
  deleteSourcePackage: (source: SourceProduct) => Promise<void>;
  fetchSourceDocuments: (sourceId: string, sourceSellerId?: string) => Promise<SourceDocument[]>;
  downloadPurchasedSource: (source: SourceProduct) => Promise<void>;
  updateStoreSettings: (patch: Partial<StoreSettings>) => Promise<void>;
  approveSellerOrder: (order: SellerServiceOrder, nextStatus: 'completed' | 'revoked') => Promise<void>;
  updateOrderStatus: (orderId: string, status: SourceOrder['status']) => Promise<void>;
  saveStoreDocument: (docItem: Omit<StoreDocument, 'createdAt' | 'updatedAt' | 'updatedBy'>) => Promise<void>;
  deleteStoreDocument: (docId: string) => Promise<void>;
  addAdminByUid: (uid: string, email: string) => Promise<void>;
  removeAdminByUid: (uid: string) => Promise<void>;
  runSeedCatalog: () => Promise<void>;
  isFirestoreSeeded: boolean;
  notice: { type: 'info' | 'error'; text: string } | null;
  clearNotice: () => void;
  showNotice: (text: string, type?: 'info' | 'error') => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: Translations;
  cookieConsent: CookieConsentState | null;
  isCookieModalOpen: boolean;
  setIsCookieModalOpen: (open: boolean) => void;
  acceptAllCookies: () => void;
  rejectOptionalCookies: () => void;
  saveCustomCookies: (preferences: boolean, analytics: boolean) => void;
  notificationChoice: NotificationChoice;
  allowNotifications: () => Promise<void>;
  denyNotifications: () => void;
  sourceNotifications: SourceNotificationItem[];
  unreadNotificationCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  latestSourceAlert: SourceProduct | null;
  dismissLatestSourceAlert: () => void;
  confirmState: ConfirmRequest | null;
  requestConfirm: (req: ConfirmRequest) => Promise<boolean>;
  resolveConfirm: (accepted: boolean) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function normalizeSource(id: string, raw: Record<string, unknown>): SourceProduct {
  return {
    id,
    title: String(raw.title || ''),
    category: (raw.category as SourceProduct['category']) || 'Web Architecture',
    tagline: String(raw.tagline || ''),
    description: String(raw.description || ''),
    priceKs: Number(raw.priceKs) || 0,
    discountPercent: Number(raw.discountPercent) || 0,
    version: String(raw.version || '1.0.0'),
    techStack: Array.isArray(raw.techStack) ? (raw.techStack as string[]) : [],
    licenseType: (raw.licenseType as SourceProduct['licenseType']) || 'Standard Commercial',
    isNew: Boolean(raw.isNew),
    published: Boolean(raw.published),
    approvalStatus: (raw.approvalStatus as SourceProduct['approvalStatus']) || 'approved',
    verificationStatus: (raw.verificationStatus as VerificationStatus) || 'unverified',
    sellerId: String(raw.sellerId || ''),
    sellerName: String(raw.sellerName || 'Creator'),
    previewImageUrl: String(raw.previewImageUrl || ''),
    livePreviewUrl: String(raw.livePreviewUrl || ''),
    previewNotes: String(raw.previewNotes || ''),
    sourceFileName: String(raw.sourceFileName || 'source-package.zip'),
    sourceFileSizeBytes: Number(raw.sourceFileSizeBytes) || 0,
    sourceFileType: String(raw.sourceFileType || 'application/zip'),
    sourceDeliveryMode: (raw.sourceDeliveryMode as 'inline' | 'url') || 'inline',
    hasPayload: Boolean(raw.hasPayload),
    documentsCount: Number(raw.documentsCount) || 0,
    salesCount: Number(raw.salesCount) || 0,
    createdAt: raw.createdAt as SourceProduct['createdAt'],
    updatedAt: raw.updatedAt as SourceProduct['updatedAt'],
  };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [hasAdminDoc, setHasAdminDoc] = useState(false);

  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [isSettingsReady, setIsSettingsReady] = useState(false);
  const [liveSources, setLiveSources] = useState<SourceProduct[]>([]);
  const [allAdminSources, setAllAdminSources] = useState<SourceProduct[]>([]);
  const [mySellerSources, setMySellerSources] = useState<SourceProduct[]>([]);

  const [liveStoreDocuments, setLiveStoreDocuments] = useState<StoreDocument[]>([]);
  const [allAdminStoreDocuments, setAllAdminStoreDocuments] = useState<StoreDocument[]>([]);

  const [entitlements, setEntitlements] = useState<Entitlement[]>([]);
  const [myOrders, setMyOrders] = useState<SourceOrder[]>([]);
  const [mySellerSales, setMySellerSales] = useState<SourceOrder[]>([]);
  const [allAdminOrders, setAllAdminOrders] = useState<SourceOrder[]>([]);
  const [mySellerOrders, setMySellerOrders] = useState<SellerServiceOrder[]>([]);
  const [allAdminSellerOrders, setAllAdminSellerOrders] = useState<SellerServiceOrder[]>([]);
  const [allAdminSellers, setAllAdminSellers] = useState<SellerProfile[]>([]);
  const [myCoinTopUps, setMyCoinTopUps] = useState<CoinTopUp[]>([]);
  const [allAdminCoinTopUps, setAllAdminCoinTopUps] = useState<CoinTopUp[]>([]);
  const [myCoinWithdrawals, setMyCoinWithdrawals] = useState<CoinWithdrawal[]>([]);
  const [allAdminCoinWithdrawals, setAllAdminCoinWithdrawals] = useState<CoinWithdrawal[]>([]);
  const [adminRecords, setAdminRecords] = useState<AdminRecord[]>([]);

  const [bagIds, setBagIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('ss_bag_ids');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [isWalletOpen, setIsWalletOpen] = useState(false);
  const [notice, setNotice] = useState<{ type: 'info' | 'error'; text: string } | null>(null);

  const [language, setLanguageState] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem('ss_language');
      if (saved === 'en' || saved === 'my' || saved === 'hi') return saved;
    } catch {
      // ignore storage errors
    }
    return 'en';
  });

  const setLanguage = useCallback((lang: LanguageCode) => {
    setLanguageState(lang);
    try {
      localStorage.setItem('ss_language', lang);
    } catch {
      // ignore storage errors
    }
    syncPreferenceCookie('lang', lang);
  }, []);

  const [cookieConsent, setCookieConsent] = useState<CookieConsentState | null>(() =>
    readCookieConsent()
  );
  const [isCookieModalOpen, setIsCookieModalOpen] = useState(false);

  const [notificationChoice, setNotificationChoice] = useState<NotificationChoice>(() =>
    readNotificationChoice()
  );
  const notificationChoiceRef = useRef<NotificationChoice>(notificationChoice);
  useEffect(() => {
    notificationChoiceRef.current = notificationChoice;
  }, [notificationChoice]);

  const [sourceNotifications, setSourceNotifications] = useState<SourceNotificationItem[]>([]);
  const [latestSourceAlert, setLatestSourceAlert] = useState<SourceProduct | null>(null);
  const hasLoadedInitialSourcesRef = useRef(false);
  const knownSourceIdsRef = useRef<Set<string>>(new Set());

  const [confirmState, setConfirmState] = useState<ConfirmRequest | null>(null);
  const confirmResolverRef = useRef<((accepted: boolean) => void) | null>(null);

  const requestConfirm = useCallback((req: ConfirmRequest): Promise<boolean> => {
    if (confirmResolverRef.current) {
      confirmResolverRef.current(false);
      confirmResolverRef.current = null;
    }
    setConfirmState(req);
    return new Promise<boolean>((resolve) => {
      confirmResolverRef.current = resolve;
    });
  }, []);

  const resolveConfirm = useCallback((accepted: boolean) => {
    setConfirmState(null);
    const resolve = confirmResolverRef.current;
    confirmResolverRef.current = null;
    resolve?.(accepted);
  }, []);

  useEffect(() => {
    return () => {
      if (confirmResolverRef.current) {
        confirmResolverRef.current(false);
        confirmResolverRef.current = null;
      }
    };
  }, []);

  const t = TRANSLATIONS[language];
  const autoSeedAttempted = useRef(false);

  const showNotice = useCallback((text: string, type: 'info' | 'error' = 'info') => {
    setNotice({ type, text });
  }, []);

  const clearNotice = useCallback(() => setNotice(null), []);

  const acceptAllCookies = useCallback(() => {
    const saved = saveCookieConsent(true, true);
    setCookieConsent(saved);
    syncPreferenceCookie('lang', language);
    if (notificationChoiceRef.current !== 'undecided') {
      syncPreferenceCookie('noti', notificationChoiceRef.current);
    }
    setIsCookieModalOpen(false);
  }, [language]);

  const rejectOptionalCookies = useCallback(() => {
    const saved = saveCookieConsent(false, false);
    setCookieConsent(saved);
    setIsCookieModalOpen(false);
  }, []);

  const saveCustomCookies = useCallback(
    (preferences: boolean, analytics: boolean) => {
      const saved = saveCookieConsent(preferences, analytics);
      setCookieConsent(saved);
      if (preferences) {
        syncPreferenceCookie('lang', language);
        if (notificationChoiceRef.current !== 'undecided') {
          syncPreferenceCookie('noti', notificationChoiceRef.current);
        }
      }
      setIsCookieModalOpen(false);
    },
    [language]
  );

  const allowNotifications = useCallback(async () => {
    const resolved = await requestBrowserNotifications();
    setNotificationChoice(resolved);
    notificationChoiceRef.current = resolved;
    if (resolved === 'allowed') {
      sendBrowserPushNotification(
        'Source Store (SS)',
        'Notifications enabled. You will be alerted whenever new sources are published.',
        'ss-welcome-noti'
      );
      showNotice('Notifications enabled for new source releases.');
    } else {
      showNotice('Browser notifications were blocked. In-app alerts remain active in the bell menu.');
    }
  }, [showNotice]);

  const denyNotifications = useCallback(() => {
    saveNotificationChoice('denied');
    setNotificationChoice('denied');
    notificationChoiceRef.current = 'denied';
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setSourceNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: true } : item))
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setSourceNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
    saveLastSeenSourceMs(Date.now());
  }, []);

  const dismissLatestSourceAlert = useCallback(() => {
    setLatestSourceAlert(null);
  }, []);

  const unreadNotificationCount = sourceNotifications.filter((n) => !n.read).length;

  useEffect(() => {
    try {
      localStorage.setItem('ss_bag_ids', JSON.stringify(bagIds));
    } catch {
      // ignore storage quota errors
    }
  }, [bagIds]);

  const isBootstrappedAdmin = Boolean(
    user?.email && user.emailVerified && user.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  );
  const isAdmin = isBootstrappedAdmin || hasAdminDoc;
  const isActiveSeller = Boolean(
    userProfile?.isSeller && userProfile?.sellerStatus === 'active'
  );
  const coinBalanceSSC = Number(userProfile?.coinBalanceSSC) || 0;

  // Preload Official Google Identity Services script & listen to session state
  useEffect(() => {
    void preloadGoogleIdentityServices().catch(() => {
      // Loaded lazily on click if initial preload is delayed
    });
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        clearGoogleMemorySession();
        setUserProfile(null);
        setHasAdminDoc(false);
        setEntitlements([]);
        setMyOrders([]);
        setMySellerSales([]);
        setMySellerOrders([]);
        setMySellerSources([]);
        setMyCoinTopUps([]);
        setMyCoinWithdrawals([]);
        setAllAdminSources([]);
        setAllAdminStoreDocuments([]);
        setAllAdminOrders([]);
        setAllAdminSellerOrders([]);
        setAllAdminSellers([]);
        setAllAdminCoinTopUps([]);
        setAllAdminCoinWithdrawals([]);
        setAdminRecords([]);
      }
    });
    return () => unsub();
  }, []);

  // Public StoreSettings listener
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'storeSettings', 'main'),
      (snap) => {
        if (snap.exists()) {
          setSettings({
            ...DEFAULT_STORE_SETTINGS,
            ...(snap.data() as Partial<StoreSettings>),
          });
          setIsSettingsReady(true);
        } else {
          setSettings(DEFAULT_STORE_SETTINGS);
          setIsSettingsReady(false);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'storeSettings/main');
      }
    );
    return () => unsub();
  }, []);

  // Public Sources listener (100% real Firestore data + real-time new source notifications)
  useEffect(() => {
    const getCreatedAtMs = (val: SourceProduct['createdAt']): number => {
      if (!val) return Date.now();
      if (val instanceof Date) return val.getTime();
      if (typeof (val as { toMillis?: () => number }).toMillis === 'function') {
        return (val as { toMillis: () => number }).toMillis();
      }
      return Date.now();
    };

    const q = query(
      collection(db, 'sources'),
      where('published', '==', true),
      where('approvalStatus', '==', 'approved'),
      limit(120)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows = snap.docs.map((d) => normalizeSource(d.id, d.data()));
        setLiveSources(rows);

        if (!hasLoadedInitialSourcesRef.current) {
          hasLoadedInitialSourcesRef.current = true;
          rows.forEach((src) => knownSourceIdsRef.current.add(src.id));

          const lastSeenMs = readLastSeenSourceMs();
          const sorted = [...rows]
            .map((src) => ({ src, createdMs: getCreatedAtMs(src.createdAt) }))
            .sort((a, b) => b.createdMs - a.createdMs)
            .slice(0, 12);

          if (lastSeenMs === 0) {
            saveLastSeenSourceMs(Date.now());
          }

          setSourceNotifications(
            sorted.map(({ src, createdMs }) => ({
              id: `src_${src.id}`,
              sourceId: src.id,
              title: src.title,
              category: src.category,
              effectivePriceSSC: computeEffectivePriceSSC(src.priceKs, src.discountPercent),
              sellerName: src.sellerName,
              createdAtMs: createdMs,
              read: lastSeenMs === 0 ? true : createdMs <= lastSeenMs,
            }))
          );
          return;
        }

        const newlyAdded: SourceProduct[] = [];
        for (const change of snap.docChanges()) {
          if (change.type === 'added' && !knownSourceIdsRef.current.has(change.doc.id)) {
            knownSourceIdsRef.current.add(change.doc.id);
            newlyAdded.push(normalizeSource(change.doc.id, change.doc.data()));
          }
        }

        if (newlyAdded.length > 0) {
          const newItems: SourceNotificationItem[] = newlyAdded.map((src) => ({
            id: `src_${src.id}`,
            sourceId: src.id,
            title: src.title,
            category: src.category,
            effectivePriceSSC: computeEffectivePriceSSC(src.priceKs, src.discountPercent),
            sellerName: src.sellerName,
            createdAtMs: getCreatedAtMs(src.createdAt),
            read: false,
          }));

          setSourceNotifications((prev) => {
            const existingIds = new Set(prev.map((p) => p.id));
            const unique = newItems.filter((item) => !existingIds.has(item.id));
            return [...unique, ...prev].slice(0, 25);
          });

          const latest = newlyAdded[0];
          setLatestSourceAlert(latest);

          if (notificationChoiceRef.current === 'allowed') {
            for (const src of newlyAdded) {
              const effPrice = computeEffectivePriceSSC(src.priceKs, src.discountPercent);
              sendBrowserPushNotification(
                `New Source: ${src.title}`,
                `${src.category} · ${effPrice.toLocaleString('en-US')} SSC by ${src.sellerName}`,
                `ss-source-${src.id}`,
                () => {
                  window.dispatchEvent(
                    new CustomEvent('ss:open-source', { detail: { sourceId: src.id } })
                  );
                }
              );
            }
          }
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'sources');
      }
    );
    return () => unsub();
  }, []);

  // Public StoreDocuments listener
  useEffect(() => {
    const q = query(collection(db, 'storeDocuments'), where('published', '==', true), limit(40));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StoreDocument, 'id'>) }));
        setLiveStoreDocuments(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'storeDocuments');
      }
    );
    return () => unsub();
  }, []);

  // User profile + coinBalanceSSC backfill + admin check
  useEffect(() => {
    if (!authReady || !user) return;

    const userRef = doc(db, 'users', user.uid);
    const ensureUserDoc = async () => {
      try {
        const existing = await getDoc(userRef);
        if (!existing.exists()) {
          const safeDisplayName =
            (user.displayName || user.email?.split('@')[0] || 'Member').trim().slice(0, 80) ||
            'Member';
          const safeEmail = (user.email || '').trim().slice(0, 160);
          const safePhotoUrl = sanitizeHttpsUrl(user.photoURL || '').slice(0, 500);
          await setDoc(userRef, {
            uid: user.uid,
            displayName: safeDisplayName,
            email: safeEmail,
            photoURL: safePhotoUrl,
            coinBalanceSSC: 0,
            isSeller: false,
            sellerStatus: 'none',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else if (existing.data().coinBalanceSSC === undefined) {
          await updateDoc(userRef, {
            coinBalanceSSC: 0,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
      }
    };
    void ensureUserDoc();

    const unsubUser = onSnapshot(
      userRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setUserProfile({
            ...data,
            coinBalanceSSC: Number(data.coinBalanceSSC) || 0,
          });
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, `users/${user.uid}`)
    );

    const unsubAdmin = onSnapshot(
      doc(db, 'admins', user.uid),
      (snap) => setHasAdminDoc(snap.exists()),
      () => setHasAdminDoc(false)
    );

    return () => {
      unsubUser();
      unsubAdmin();
    };
  }, [authReady, user]);

  // Auto-initialize storeSettings & policy docs, and purge unpurchased legacy demo items on Admin login
  useEffect(() => {
    if (!authReady || !user || !isAdmin || autoSeedAttempted.current) return;
    autoSeedAttempted.current = true;
    const initOrMigrate = async () => {
      try {
        const settingsRef = doc(db, 'storeSettings', 'main');
        const settingsSnap = await getDoc(settingsRef);
        if (!settingsSnap.exists()) {
          await seedInitialStoreData(user.uid, user.email || BOOTSTRAPPED_ADMIN_EMAIL);
        } else {
          const cur = settingsSnap.data() as Partial<StoreSettings>;
          if (
            !cur.topUpNumber ||
            cur.commissionPercent === 10 ||
            cur.currencyLabel !== 'SSC' ||
            String(cur.paymentInstructions || '').includes('KBZ')
          ) {
            await setDoc(
              settingsRef,
              {
                ...DEFAULT_STORE_SETTINGS,
                ...cur,
                commissionPercent: 1,
                currencyLabel: 'SSC',
                topUpNumber: DEFAULT_STORE_SETTINGS.topUpNumber,
                topUpAccountName: DEFAULT_STORE_SETTINGS.topUpAccountName,
                paymentInstructions: DEFAULT_STORE_SETTINGS.paymentInstructions,
                updatedBy: user.email || user.uid,
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            );
          }
        }
        await purgeDemoSeedSources();
      } catch (error) {
        console.error('Initial store bootstrap/cleanup failed:', error);
      }
    };
    void initOrMigrate();
  }, [authReady, user, isAdmin]);

  // Authenticated user listeners
  useEffect(() => {
    if (!authReady || !user) return;

    const unsubEnt = onSnapshot(
      query(collection(db, 'entitlements'), where('userId', '==', user.uid), limit(100)),
      (snap) => {
        setEntitlements(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Entitlement, 'id'>) })));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'entitlements')
    );

    const unsubMyOrders = onSnapshot(
      query(collection(db, 'orders'), where('buyerId', '==', user.uid), limit(100)),
      (snap) => {
        setMyOrders(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SourceOrder, 'id'>) })));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'orders')
    );

    const unsubMySales = onSnapshot(
      query(collection(db, 'orders'), where('sellerId', '==', user.uid), limit(100)),
      (snap) => {
        setMySellerSales(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SourceOrder, 'id'>) })));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'orders/seller')
    );

    const unsubSellerOrders = onSnapshot(
      query(collection(db, 'sellerOrders'), where('userId', '==', user.uid), limit(50)),
      (snap) => {
        setMySellerOrders(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SellerServiceOrder, 'id'>) }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'sellerOrders')
    );

    const unsubMySources = onSnapshot(
      query(collection(db, 'sources'), where('sellerId', '==', user.uid), limit(100)),
      (snap) => {
        setMySellerSources(snap.docs.map((d) => normalizeSource(d.id, d.data())));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'sources/mine')
    );

    const unsubMyTopUps = onSnapshot(
      query(collection(db, 'coinTopUps'), where('userId', '==', user.uid), limit(100)),
      (snap) => {
        setMyCoinTopUps(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CoinTopUp, 'id'>) }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'coinTopUps')
    );

    const unsubMyWithdrawals = onSnapshot(
      query(collection(db, 'coinWithdrawals'), where('userId', '==', user.uid), limit(100)),
      (snap) => {
        setMyCoinWithdrawals(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CoinWithdrawal, 'id'>) }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'coinWithdrawals')
    );

    return () => {
      unsubEnt();
      unsubMyOrders();
      unsubMySales();
      unsubSellerOrders();
      unsubMySources();
      unsubMyTopUps();
      unsubMyWithdrawals();
    };
  }, [authReady, user]);

  // Admin-only listeners
  useEffect(() => {
    if (!authReady || !user || !isBootstrappedAdmin) return;

    const unsubAllSources = onSnapshot(
      query(collection(db, 'sources'), limit(150)),
      (snap) => {
        setAllAdminSources(snap.docs.map((d) => normalizeSource(d.id, d.data())));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'sources/admin')
    );

    const unsubAllStoreDocs = onSnapshot(
      query(collection(db, 'storeDocuments'), limit(60)),
      (snap) => {
        setAllAdminStoreDocuments(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StoreDocument, 'id'>) }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'storeDocuments/admin')
    );

    const unsubAllOrders = onSnapshot(
      query(collection(db, 'orders'), limit(150)),
      (snap) => {
        setAllAdminOrders(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SourceOrder, 'id'>) }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'orders/admin')
    );

    const unsubAllSellerOrders = onSnapshot(
      query(collection(db, 'sellerOrders'), limit(150)),
      (snap) => {
        setAllAdminSellerOrders(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SellerServiceOrder, 'id'>) }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'sellerOrders/admin')
    );

    const unsubSellers = onSnapshot(
      query(collection(db, 'sellers'), limit(150)),
      (snap) => {
        setAllAdminSellers(snap.docs.map((d) => d.data() as SellerProfile));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'sellers/admin')
    );

    const unsubTopUps = onSnapshot(
      query(collection(db, 'coinTopUps'), limit(150)),
      (snap) => {
        setAllAdminCoinTopUps(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CoinTopUp, 'id'>) }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'coinTopUps/admin')
    );

    const unsubWithdrawals = onSnapshot(
      query(collection(db, 'coinWithdrawals'), limit(150)),
      (snap) => {
        setAllAdminCoinWithdrawals(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CoinWithdrawal, 'id'>) }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'coinWithdrawals/admin')
    );

    const unsubAdmins = onSnapshot(
      query(collection(db, 'admins'), limit(50)),
      (snap) => {
        setAdminRecords(snap.docs.map((d) => d.data() as AdminRecord));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'admins/admin')
    );

    return () => {
      unsubAllSources();
      unsubAllStoreDocs();
      unsubAllOrders();
      unsubAllSellerOrders();
      unsubSellers();
      unsubTopUps();
      unsubWithdrawals();
      unsubAdmins();
    };
  }, [authReady, user, isBootstrappedAdmin]);

  const sources = liveSources;
  const storeDocuments = liveStoreDocuments;
  const isFirestoreSeeded = isSettingsReady;

  const signInWithGoogle = useCallback(async () => {
    try {
      const { accessToken, profile } = await signInWithOfficialGoogle();
      const credential = GoogleAuthProvider.credential(null, accessToken);
      await signInWithCredential(auth, credential);
      showNotice(`Signed in with Google (${profile.email}).`);
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (
        isUsingCustomGoogleClientId() &&
        (msg.includes('auth/invalid-credential') || msg.toLowerCase().includes('audience'))
      ) {
        showNotice(
          'Official Google Sign-In succeeded, but Firestore Auth rejected the OAuth Client ID audience. Add 711417720491-dfp2da1d8kv2dmsmhv6ospdhkj5d88js.apps.googleusercontent.com to Safelist client IDs under Firebase Authentication → Google → Web SDK configuration.',
          'error'
        );
        return;
      }
      showNotice(getReadableErrorMessage(error, 'Google Sign-In cancelled or failed.'), 'error');
    }
  }, [showNotice]);

  const logout = useCallback(async () => {
    signOutOfficialGoogle();
    await signOut(auth);
    showNotice('Signed out.');
  }, [showNotice]);

  const addToBag = useCallback(
    (sourceId: string) => {
      const target = sources.find((s) => s.id === sourceId);
      if (target && user && target.sellerId === user.uid) {
        showNotice('You cannot purchase your own source listing.', 'error');
        return;
      }
      setBagIds((prev) => (prev.includes(sourceId) ? prev : [...prev, sourceId]));
      setIsBagOpen(true);
    },
    [sources, user, showNotice]
  );

  const removeFromBag = useCallback((sourceId: string) => {
    setBagIds((prev) => prev.filter((id) => id !== sourceId));
  }, []);

  const clearBag = useCallback(() => setBagIds([]), []);

  const hasEntitlement = useCallback(
    (sourceId: string) => entitlements.some((e) => e.sourceId === sourceId),
    [entitlements]
  );

  const getEntitlement = useCallback(
    (sourceId: string) => entitlements.find((e) => e.sourceId === sourceId),
    [entitlements]
  );

  // Step 1: Initiate automated Wave Pay SSC Deposit via PayGate Myanmar
  const initiateWaveDeposit = useCallback(
    async (amountSSC: number): Promise<WaveDepositSession> => {
      if (!user) throw new Error('Please sign in with Google first.');
      const cleanAmount = Math.round(Number(amountSSC) || 0);
      if (cleanAmount < 1000) {
        throw new Error('Minimum SSC Coin top-up is 1,000 SSC (1,000 MMK).');
      }
      const idToken = await user.getIdToken();
      return initiatePayGateWaveDeposit(idToken, cleanAmount);
    },
    [user]
  );

  // Step 2: Verify Wave Pay transfer via PayGate Myanmar and record SSC Top-Up
  const verifyWaveDeposit = useCallback(
    async (
      authToken: string,
      expectedAmountSSC: number,
      transactionCode: string
    ): Promise<{ creditedImmediately: boolean; amountSSC: number; trxId: string }> => {
      if (!user) throw new Error('Please sign in with Google first.');
      const cleanCode = transactionCode.trim();
      if (cleanCode.length < 4) {
        throw new Error('Enter your Wave Pay last 5 digits or full transaction ID.');
      }

      const idToken = await user.getIdToken();
      const verified = await verifyPayGateWaveDeposit(idToken, authToken, cleanCode);
      const finalAmount = Math.max(1000, Math.round(verified.amount || expectedAmountSSC));
      const trxId = (verified.trx_id || cleanCode).slice(0, 80);
      const topUpId = createDocId('topup');

      try {
        if (isAdmin) {
          const userRef = doc(db, 'users', user.uid);
          const userSnap = await getDoc(userRef);
          const currentBal = userSnap.exists() ? Number(userSnap.data().coinBalanceSSC) || 0 : 0;
          const batch = writeBatch(db);
          batch.set(doc(db, 'coinTopUps', topUpId), {
            userId: user.uid,
            userName: (user.displayName || 'Member').slice(0, 80),
            userEmail: (user.email || '').slice(0, 160),
            amountSSC: finalAmount,
            paymentMethod: 'WavePay',
            paymentReference: trxId,
            senderPhone: 'PayGate-Verified',
            status: 'approved',
            reviewedBy: 'paygate-wave-api',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.update(userRef, {
            coinBalanceSSC: currentBal + finalAmount,
            lastTopUpId: topUpId,
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
          showNotice(
            `Wave Pay verified (Trx: ${trxId}). ${finalAmount.toLocaleString('en-US')} SSC credited to your wallet!`
          );
          return { creditedImmediately: true, amountSSC: finalAmount, trxId };
        }

        await setDoc(doc(db, 'coinTopUps', topUpId), {
          userId: user.uid,
          userName: (user.displayName || 'Member').slice(0, 80),
          userEmail: (user.email || '').slice(0, 160),
          amountSSC: finalAmount,
          paymentMethod: 'WavePay',
          paymentReference: trxId,
          senderPhone: 'PayGate-Verified',
          status: 'pending',
          reviewedBy: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showNotice(
          `Wave Pay verified via PayGate (Trx: ${trxId}) for ${finalAmount.toLocaleString('en-US')} SSC. Queued for Admin SSC ledger release.`
        );
        return { creditedImmediately: false, amountSSC: finalAmount, trxId };
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `coinTopUps/${topUpId}`);
      }
    },
    [user, isAdmin, showNotice]
  );

  const reviewCoinTopUp = useCallback(
    async (topUp: CoinTopUp, status: 'approved' | 'rejected') => {
      if (!user || !isAdmin) throw new Error('Admin access required.');
      const batch = writeBatch(db);
      batch.update(doc(db, 'coinTopUps', topUp.id), {
        status,
        reviewedBy: (user.email || user.uid).slice(0, 128),
        updatedAt: serverTimestamp(),
      });

      if (status === 'approved') {
        const userSnap = await getDoc(doc(db, 'users', topUp.userId));
        const currentBal = userSnap.exists() ? Number(userSnap.data().coinBalanceSSC) || 0 : 0;
        batch.update(doc(db, 'users', topUp.userId), {
          coinBalanceSSC: currentBal + topUp.amountSSC,
          lastTopUpId: topUp.id,
          updatedAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
        showNotice(
          status === 'approved'
            ? `Approved and credited ${topUp.amountSSC.toLocaleString('en-US')} SSC to ${topUp.userName}.`
            : `Rejected top-up request from ${topUp.userName}.`
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `coinTopUps/${topUp.id}`);
      }
    },
    [user, isAdmin, showNotice]
  );

  // Seller SSC Coin Cash-Out / Withdrawal to MMK via Wave Pay PayGate
  const requestCoinWithdrawal = useCallback(
    async (amountSSC: number, accountNumber: string, accountName: string) => {
      if (!user) throw new Error('Please sign in with Google first.');
      if (!isActiveSeller) {
        throw new Error('Active Seller Service membership is required to withdraw SSC.');
      }
      const cleanAmount = Math.round(Number(amountSSC) || 0);
      if (cleanAmount < 1000) {
        throw new Error('Minimum withdrawal is 1,000 SSC (1,000 MMK).');
      }
      if (cleanAmount > coinBalanceSSC) {
        throw new Error(
          `Insufficient SSC balance. Available: ${coinBalanceSSC.toLocaleString('en-US')} SSC.`
        );
      }
      const cleanAccount = accountNumber.trim();
      const cleanName = accountName.trim();
      if (cleanAccount.length < 6 || cleanAccount.length > 40) {
        throw new Error('Please enter a valid Wave Pay phone number.');
      }
      if (cleanName.length < 2 || cleanName.length > 80) {
        throw new Error('Please enter the Wave Pay account holder name.');
      }

      const withdrawalId = createDocId('wd');
      const studioLabel =
        userProfile?.displayName || user.displayName || user.email?.split('@')[0] || 'Seller';

      const batch = writeBatch(db);
      batch.set(doc(db, 'coinWithdrawals', withdrawalId), {
        userId: user.uid,
        userName: (user.displayName || studioLabel).slice(0, 80),
        userEmail: (user.email || '').slice(0, 160),
        studioName: studioLabel.slice(0, 100),
        amountSSC: cleanAmount,
        paymentMethod: 'WavePay',
        accountNumber: cleanAccount,
        accountName: cleanName,
        payoutReference: '',
        status: 'pending',
        reviewedBy: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.update(doc(db, 'users', user.uid), {
        coinBalanceSSC: coinBalanceSSC - cleanAmount,
        lastWithdrawalId: withdrawalId,
        updatedAt: serverTimestamp(),
      });

      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `coinWithdrawals/${withdrawalId}`);
      }

      // Immediately attempt automated Wave Pay disbursement via PayGate
      try {
        const idToken = await user.getIdToken();
        const payout = await withdrawPayGateWavePayout(
          idToken,
          withdrawalId,
          cleanAmount,
          cleanAccount
        );
        const rawTrx = String(payout.trx_id || '').trim().replace(/[^a-zA-Z0-9._-]/g, '-');
        const trxRef = (rawTrx.length >= 4 ? rawTrx : `PG-${Date.now()}`).slice(0, 80);
        await updateDoc(doc(db, 'coinWithdrawals', withdrawalId), {
          status: 'paid',
          payoutReference: trxRef,
          reviewedBy: 'paygate-wave-api',
          updatedAt: serverTimestamp(),
        });
        showNotice(
          `Wave Pay payout sent! ${cleanAmount.toLocaleString('en-US')} MMK disbursed to ${payout.receiver || cleanAccount} (Trx: ${trxRef}).`
        );
      } catch (gatewayErr) {
        const msg = getReadableErrorMessage(
          gatewayErr,
          'Wave PayGate payout could not complete immediately.'
        );
        showNotice(
          `Withdrawal held as pending (${msg}). Admin can retry Wave PayGate payout or refund SSC.`,
          'error'
        );
      }
    },
    [user, userProfile, isActiveSeller, coinBalanceSSC, showNotice]
  );

  const disburseWithdrawalViaPayGate = useCallback(
    async (withdrawal: CoinWithdrawal) => {
      if (!user || !isAdmin) throw new Error('Admin access required.');
      if (withdrawal.status !== 'pending') {
        throw new Error('Withdrawal is no longer pending.');
      }
      if (withdrawal.paymentMethod !== 'WavePay') {
        throw new Error('Only Wave Pay withdrawals can be disbursed through PayGate.');
      }
      const idToken = await user.getIdToken();
      const payout = await withdrawPayGateWavePayout(
        idToken,
        withdrawal.id,
        withdrawal.amountSSC,
        withdrawal.accountNumber.trim()
      );
      const trxRef = (payout.trx_id || `PG-${Date.now()}`).slice(0, 80);
      try {
        await updateDoc(doc(db, 'coinWithdrawals', withdrawal.id), {
          status: 'paid',
          payoutReference: trxRef,
          reviewedBy: (user.email || 'paygate-wave-api').slice(0, 128),
          updatedAt: serverTimestamp(),
        });
        showNotice(
          `Disbursed ${withdrawal.amountSSC.toLocaleString('en-US')} MMK to ${withdrawal.accountNumber} via Wave PayGate (Trx: ${trxRef}).`
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `coinWithdrawals/${withdrawal.id}`);
      }
    },
    [user, isAdmin, showNotice]
  );

  const reviewCoinWithdrawal = useCallback(
    async (
      withdrawal: CoinWithdrawal,
      status: 'paid' | 'rejected',
      payoutReference = ''
    ) => {
      if (!user || !isAdmin) throw new Error('Admin access required.');
      const batch = writeBatch(db);
      batch.update(doc(db, 'coinWithdrawals', withdrawal.id), {
        status,
        payoutReference: payoutReference.trim().slice(0, 80),
        reviewedBy: (user.email || user.uid).slice(0, 128),
        updatedAt: serverTimestamp(),
      });

      if (status === 'rejected') {
        const sellerSnap = await getDoc(doc(db, 'users', withdrawal.userId));
        const currentBal = sellerSnap.exists() ? Number(sellerSnap.data().coinBalanceSSC) || 0 : 0;
        batch.update(doc(db, 'users', withdrawal.userId), {
          coinBalanceSSC: currentBal + withdrawal.amountSSC,
          lastWithdrawalId: withdrawal.id,
          updatedAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
        showNotice(
          status === 'paid'
            ? `Marked withdrawal of ${withdrawal.amountSSC.toLocaleString('en-US')} MMK for ${withdrawal.userName} as paid.`
            : `Rejected withdrawal and refunded ${withdrawal.amountSSC.toLocaleString('en-US')} SSC to ${withdrawal.userName}.`
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `coinWithdrawals/${withdrawal.id}`);
      }
    },
    [user, isAdmin, showNotice]
  );

  const adjustUserCoinBalance = useCallback(
    async (identifier: string, amountSSC: number) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const cleanIdentifier = identifier.trim();
      if (!cleanIdentifier) {
        throw new Error('Please enter a Google email address or Firebase User UID.');
      }

      const delta = Math.round(Number(amountSSC) || 0);
      if (delta === 0) {
        throw new Error('Please enter a non-zero SSC amount.');
      }

      let targetDocRef = null as ReturnType<typeof doc> | null;
      let targetData: Record<string, unknown> | null = null;
      let targetId = cleanIdentifier;

      if (cleanIdentifier.includes('@')) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanIdentifier)) {
          throw new Error('Please enter a valid email address.');
        }
        const lowerEmail = cleanIdentifier.toLowerCase();
        try {
          let snap = await getDocs(
            query(collection(db, 'users'), where('email', '==', cleanIdentifier), limit(1))
          );
          if (snap.empty && lowerEmail !== cleanIdentifier) {
            snap = await getDocs(
              query(collection(db, 'users'), where('email', '==', lowerEmail), limit(1))
            );
          }
          let matched: (typeof snap.docs)[number] | undefined = snap.docs[0];
          if (!matched) {
            const scanSnap = await getDocs(query(collection(db, 'users'), limit(200)));
            matched = scanSnap.docs.find(
              (d) => String(d.data().email || '').trim().toLowerCase() === lowerEmail
            );
          }
          if (!matched) {
            throw new Error(
              `No account found for "${cleanIdentifier}". The user must sign in once with Google first.`
            );
          }
          targetDocRef = matched.ref;
          targetData = matched.data() as Record<string, unknown>;
          targetId = matched.id;
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
            throw new Error(
              'Only the Primary Admin can look up users by email. Delegated admins should enter Firebase User UID.'
            );
          }
          throw err;
        }
      } else {
        if (!/^[a-zA-Z0-9_-]{1,128}$/.test(cleanIdentifier)) {
          throw new Error('Invalid Firebase User UID format.');
        }
        const userRef = doc(db, 'users', cleanIdentifier);
        const snap = await getDoc(userRef);
        if (!snap.exists()) throw new Error('User profile not found.');
        targetDocRef = userRef;
        targetData = snap.data() as Record<string, unknown>;
        targetId = snap.id;
      }

      const cur = Number(targetData?.coinBalanceSSC) || 0;
      const next = Math.max(0, cur + delta);
      try {
        await updateDoc(targetDocRef, {
          coinBalanceSSC: next,
          updatedAt: serverTimestamp(),
        });
        const label = String(targetData?.email || targetId);
        showNotice(
          `${delta > 0 ? 'Credited' : 'Updated'} ${Math.abs(delta).toLocaleString('en-US')} SSC for ${label}. New balance: ${next.toLocaleString('en-US')} SSC.`
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${targetId}`);
      }
    },
    [isAdmin, showNotice]
  );

  // Purchase sources using SSC Coin with 1% platform commission
  const purchaseSources = useCallback(
    async (sourceIds: string[]) => {
      if (!user) {
        throw new Error('Please sign in with Google before completing your purchase.');
      }
      if (!isFirestoreSeeded) {
        throw new Error('Store catalog is not yet initialized in Firestore.');
      }

      const targetItems = sourceIds
        .map((id) => sources.find((s) => s.id === id))
        .filter((s): s is SourceProduct => Boolean(s))
        .filter((s) => !hasEntitlement(s.id) && s.sellerId !== user.uid);

      if (targetItems.length === 0) {
        throw new Error('No purchasable items selected.');
      }
      if (targetItems.length > 20) {
        throw new Error('Checkout is limited to 20 source packages per order batch.');
      }

      const totalCostSSC = targetItems.reduce(
        (sum, s) => sum + computeEffectivePriceSSC(s.priceKs, s.discountPercent),
        0
      );

      let runningBuyerBal = coinBalanceSSC;
      if (runningBuyerBal < totalCostSSC) {
        throw new Error(
          `Insufficient SSC balance. Need ${totalCostSSC.toLocaleString('en-US')} SSC, you have ${runningBuyerBal.toLocaleString('en-US')} SSC.`
        );
      }

      const commRate = Number(settings.commissionPercent) >= 0 ? Number(settings.commissionPercent) : 1;

      try {
        for (const src of targetItems) {
          const effectivePrice = computeEffectivePriceSSC(src.priceKs, src.discountPercent);
          const commissionKs = Math.round((effectivePrice * commRate) / 100);
          const sellerNetKs = effectivePrice - commissionKs;

          const orderId = createDocId('ord');
          const licenseKey = generateLicenseKey('SS');
          const entitlementId = `${user.uid}_${src.id}`;

          const batch = writeBatch(db);

          batch.set(doc(db, 'orders', orderId), {
            buyerId: user.uid,
            buyerName: (user.displayName || 'Customer').slice(0, 80),
            buyerEmail: (user.email || '').slice(0, 160),
            sourceId: src.id,
            sourceTitle: src.title.slice(0, 140),
            sellerId: src.sellerId,
            amountKs: effectivePrice,
            commissionKs,
            sellerNetKs,
            paymentMethod: 'SSC Coin',
            paymentReference: `SSC-${orderId.slice(-6).toUpperCase()}`,
            licenseKey,
            status: 'completed',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          batch.set(doc(db, 'entitlements', entitlementId), {
            userId: user.uid,
            sourceId: src.id,
            orderId,
            licenseKey,
            grantedAt: serverTimestamp(),
          });

          batch.update(doc(db, 'sources', src.id), {
            salesCount: increment(1),
            updatedAt: serverTimestamp(),
          });

          runningBuyerBal -= effectivePrice;
          batch.update(doc(db, 'users', user.uid), {
            coinBalanceSSC: increment(-effectivePrice),
            lastOrderId: orderId,
            updatedAt: serverTimestamp(),
          });

          // Atomically credit seller net SSC (after 1% commission) without reading private seller user doc
          if (sellerNetKs > 0 && src.sellerId && src.sellerId !== user.uid) {
            batch.update(doc(db, 'users', src.sellerId), {
              coinBalanceSSC: increment(sellerNetKs),
              lastOrderId: orderId,
              updatedAt: serverTimestamp(),
            });
          }

          await batch.commit();
        }

        setBagIds((prev) => prev.filter((id) => !sourceIds.includes(id)));
        showNotice('Purchased with SSC Coins. Source downloads and license keys are unlocked in Library.');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'orders');
      }
    },
    [user, isFirestoreSeeded, sources, hasEntitlement, coinBalanceSSC, settings.commissionPercent, showNotice]
  );

  // Purchase Seller Service using SSC Coin (default 35,000 SSC)
  const purchaseSellerService = useCallback(
    async (studioName: string): Promise<'completed' | 'pending'> => {
      if (!user) {
        throw new Error('Please sign in with Google to activate Seller Service.');
      }
      const cleanStudio = studioName.trim();
      if (cleanStudio.length < 2) {
        throw new Error('Please enter your Studio or Developer Name.');
      }

      const settingsSnap = await getDoc(doc(db, 'storeSettings', 'main'));
      if (!settingsSnap.exists()) {
        throw new Error('Store settings have not been initialized yet by an Administrator.');
      }
      const liveSettings = settingsSnap.data() as StoreSettings;
      const feeSSC = Number(liveSettings.sellerServicePriceKs) || 0;

      if (coinBalanceSSC < feeSSC) {
        throw new Error(
          `Insufficient SSC Coin balance (${coinBalanceSSC.toLocaleString('en-US')} SSC). Need ${feeSSC.toLocaleString('en-US')} SSC.`
        );
      }

      const orderId = createDocId('sord');
      const isAuto = Boolean(liveSettings.autoApproveSellerService);
      const nextOrderStatus = isAuto ? 'completed' : 'pending';

      const batch = writeBatch(db);

      batch.set(doc(db, 'sellerOrders', orderId), {
        userId: user.uid,
        userName: (user.displayName || 'Creator').slice(0, 80),
        userEmail: (user.email || '').slice(0, 160),
        studioName: cleanStudio.slice(0, 100),
        amountKs: feeSSC,
        paymentMethod: 'SSC Coin',
        paymentReference: `SSC-${orderId.slice(-6).toUpperCase()}`,
        status: nextOrderStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.update(doc(db, 'users', user.uid), {
        isSeller: isAuto ? true : Boolean(userProfile?.isSeller),
        sellerStatus: isAuto ? 'active' : 'pending',
        sellerOrderId: orderId,
        coinBalanceSSC: coinBalanceSSC - feeSSC,
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'sellers', user.uid), {
        uid: user.uid,
        displayName: (user.displayName || 'Creator').slice(0, 80),
        studioName: cleanStudio.slice(0, 100),
        bio: 'Verified Source Store contributor.',
        status: isAuto ? 'active' : 'pending',
        sellerOrderId: orderId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      try {
        await batch.commit();
        showNotice(
          isAuto
            ? 'Seller Service activated with SSC Coins. Uploads now publish immediately.'
            : 'Seller Service order submitted for Admin verification.'
        );
        return nextOrderStatus;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'sellerOrders');
      }
    },
    [user, userProfile?.isSeller, coinBalanceSSC, showNotice]
  );

  // Save source package:
  // - Goes Public immediately (approvalStatus: 'approved', no approval needed)
  // - New seller uploads start as 'unverified' (Admin uploads default to 'verified')
  // - Verified sources lock base priceKs for sellers; Discount % remains editable
  const saveSourcePackage = useCallback(
    async (input: NewSourceInput): Promise<string> => {
      if (!user) throw new Error('Sign in required.');
      if (!isAdmin && !isActiveSeller) {
        throw new Error('Seller Service activation is required before uploading source packages.');
      }

      const sourceId = input.id || createDocId('src');
      const isEditing = Boolean(input.id);
      const existingSource = isEditing
        ? [...allAdminSources, ...mySellerSources, ...sources].find((s) => s.id === sourceId)
        : undefined;

      const isLockedVerified =
        !isAdmin && existingSource?.verificationStatus === 'verified';

      const safePreviewImageUrl = sanitizePreviewImageUrl(input.previewImageUrl).slice(0, 350000);
      const safeLivePreviewUrl = sanitizeHttpsUrl(input.livePreviewUrl).slice(0, 500);
      const safeExternalDownloadUrl = sanitizeHttpsUrl(input.externalDownloadUrl).slice(0, 1000);

      const batch = writeBatch(db);
      const sellerName =
        userProfile?.displayName || user.displayName || (isAdmin ? 'Source Store Admin' : 'Creator');

      const checksumSha256 = await computeSha256Hex(
        input.contentBase64 || safeExternalDownloadUrl || input.sourceFileName
      );

      const safeDiscount = Math.min(90, Math.max(0, Math.round(Number(input.discountPercent) || 0)));

      const safeFileName = input.sourceFileName.trim().slice(0, 200) || 'source-package.zip';
      const sellingDocumentsCount = input.documents.filter((d) => !isGalleryImageDocument(d)).length;

      if (isEditing) {
        const updatePayload: Record<string, unknown> = {
          title: input.title.trim().slice(0, 120),
          category: input.category,
          tagline: input.tagline.trim().slice(0, 160),
          description: input.description.trim().slice(0, 4000),
          discountPercent: safeDiscount,
          version: input.version.trim().slice(0, 32) || '1.0.0',
          techStack: input.techStack.slice(0, 10),
          licenseType: input.licenseType,
          isNew: input.isNew,
          published: input.published,
          previewImageUrl: safePreviewImageUrl,
          livePreviewUrl: safeLivePreviewUrl,
          previewNotes: input.previewNotes.trim().slice(0, 1000),
          sourceFileName: safeFileName,
          sourceFileSizeBytes: Math.max(0, Number(input.sourceFileSizeBytes) || 0),
          sourceFileType: input.sourceFileType.slice(0, 120),
          sourceDeliveryMode: input.sourceDeliveryMode,
          hasPayload: Boolean(input.contentBase64 || safeExternalDownloadUrl || existingSource?.hasPayload),
          documentsCount: sellingDocumentsCount,
          updatedAt: serverTimestamp(),
        };
        if (!isLockedVerified) {
          updatePayload.priceKs = Math.max(0, Number(input.priceKs) || 0);
        }
        batch.update(doc(db, 'sources', sourceId), updatePayload);
      } else {
        batch.set(doc(db, 'sources', sourceId), {
          title: input.title.trim().slice(0, 120),
          category: input.category,
          tagline: input.tagline.trim().slice(0, 160),
          description: input.description.trim().slice(0, 4000),
          priceKs: Math.max(0, Number(input.priceKs) || 0),
          discountPercent: safeDiscount,
          version: input.version.trim().slice(0, 32) || '1.0.0',
          techStack: input.techStack.slice(0, 10),
          licenseType: input.licenseType,
          isNew: input.isNew,
          published: input.published,
          approvalStatus: 'approved',
          verificationStatus: isAdmin ? 'verified' : 'unverified',
          sellerId: user.uid,
          sellerName: sellerName.slice(0, 80),
          previewImageUrl: safePreviewImageUrl,
          livePreviewUrl: safeLivePreviewUrl,
          previewNotes: input.previewNotes.trim().slice(0, 1000),
          sourceFileName: safeFileName,
          sourceFileSizeBytes: Math.max(0, Number(input.sourceFileSizeBytes) || 0),
          sourceFileType: input.sourceFileType.slice(0, 120),
          sourceDeliveryMode: input.sourceDeliveryMode,
          hasPayload: Boolean(input.contentBase64 || safeExternalDownloadUrl),
          documentsCount: sellingDocumentsCount,
          salesCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      if (input.contentBase64 || safeExternalDownloadUrl || !isEditing) {
        const payloadRef = doc(db, 'sourcePayloads', sourceId);
        if (isEditing) {
          const existingPayload = await getDoc(payloadRef);
          if (existingPayload.exists()) {
            batch.update(payloadRef, {
              fileName: safeFileName,
              mimeType: input.sourceFileType.slice(0, 120),
              fileSizeBytes: Math.max(0, Number(input.sourceFileSizeBytes) || 0),
              contentBase64: input.contentBase64.slice(0, 750000),
              externalDownloadUrl: safeExternalDownloadUrl,
              checksumSha256,
              updatedAt: serverTimestamp(),
            });
          } else {
            batch.set(payloadRef, {
              sourceId,
              sellerId: user.uid,
              fileName: safeFileName,
              mimeType: input.sourceFileType.slice(0, 120),
              fileSizeBytes: Math.max(0, Number(input.sourceFileSizeBytes) || 0),
              contentBase64: input.contentBase64.slice(0, 750000),
              externalDownloadUrl: safeExternalDownloadUrl,
              checksumSha256,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } else {
          batch.set(payloadRef, {
            sourceId,
            sellerId: user.uid,
            fileName: safeFileName,
            mimeType: input.sourceFileType.slice(0, 120),
            fileSizeBytes: Math.max(0, Number(input.sourceFileSizeBytes) || 0),
            contentBase64: input.contentBase64.slice(0, 750000),
            externalDownloadUrl: safeExternalDownloadUrl,
            checksumSha256,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      const existingDocIds = new Set<string>();
      if (isEditing) {
        try {
          const existingDocsSnap = await getDocs(
            query(collection(db, 'sources', sourceId, 'documents'), limit(100))
          );
          existingDocsSnap.docs.forEach((d) => existingDocIds.add(d.id));
        } catch {
          // If unable to pre-read, fall back to input id check
        }
      }

      const submittedDocIds = new Set<string>();
      for (const docItem of input.documents) {
        const docId = docItem.id || createDocId('sdoc');
        submittedDocIds.add(docId);
        const docRef = doc(db, 'sources', sourceId, 'documents', docId);
        if (isEditing && existingDocIds.has(docId)) {
          batch.update(docRef, {
            title: docItem.title.trim().slice(0, 140),
            docType: docItem.docType,
            summary: docItem.summary.trim().slice(0, 400),
            contentMarkdown: docItem.contentMarkdown.slice(0, 50000),
            attachmentName: docItem.attachmentName.slice(0, 200),
            attachmentBase64: docItem.attachmentBase64.slice(0, 400000),
            isPublicPreview: docItem.isPublicPreview,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(docRef, {
            sourceId,
            sellerId: user.uid,
            title: docItem.title.trim().slice(0, 140),
            docType: docItem.docType,
            summary: docItem.summary.trim().slice(0, 400),
            contentMarkdown: docItem.contentMarkdown.slice(0, 50000),
            attachmentName: docItem.attachmentName.slice(0, 200),
            attachmentBase64: docItem.attachmentBase64.slice(0, 400000),
            isPublicPreview: docItem.isPublicPreview,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      if (isEditing && existingDocIds.size > 0) {
        for (const oldDocId of existingDocIds) {
          if (!submittedDocIds.has(oldDocId)) {
            batch.delete(doc(db, 'sources', sourceId, 'documents', oldDocId));
          }
        }
      }

      try {
        await batch.commit();
        showNotice(
          isEditing
            ? 'Source package updated.'
            : isAdmin
              ? 'Verified source package published.'
              : 'Source published directly to the public catalog (Unverified).'
        );
        return sourceId;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `sources/${sourceId}`);
      }
    },
    [
      user,
      userProfile,
      isAdmin,
      isActiveSeller,
      allAdminSources,
      mySellerSources,
      sources,
      showNotice,
    ]
  );

  const updateSourceQuick = useCallback(
    async (sourceId: string, patch: Partial<SourceProduct>) => {
      try {
        await updateDoc(doc(db, 'sources', sourceId), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
        showNotice('Source listing updated.');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `sources/${sourceId}`);
      }
    },
    [showNotice]
  );

  const setSourceVerification = useCallback(
    async (sourceId: string, status: VerificationStatus) => {
      if (!isAdmin) throw new Error('Admin privileges required.');
      try {
        await updateDoc(doc(db, 'sources', sourceId), {
          verificationStatus: status,
          updatedAt: serverTimestamp(),
        });
        showNotice(
          status === 'verified'
            ? 'Source marked as Verified. Base price and deletion are now locked for seller.'
            : 'Source set to Unverified.'
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `sources/${sourceId}`);
      }
    },
    [isAdmin, showNotice]
  );

  const deleteSourcePackage = useCallback(
    async (source: SourceProduct) => {
      if (!isAdmin && source.verificationStatus === 'verified') {
        throw new Error('Verified sources cannot be deleted by sellers.');
      }
      try {
        await deleteDoc(doc(db, 'sources', source.id));
        try {
          await deleteDoc(doc(db, 'sourcePayloads', source.id));
        } catch {
          // ignore if payload did not exist
        }
        showNotice('Source package removed.');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `sources/${source.id}`);
      }
    },
    [isAdmin, showNotice]
  );

  const fetchSourceDocuments = useCallback(
    async (sourceId: string, sourceSellerId?: string): Promise<SourceDocument[]> => {
      try {
        const canReadAll =
          isAdmin ||
          hasEntitlement(sourceId) ||
          Boolean(sourceSellerId && user && sourceSellerId === user.uid);
        const q = canReadAll
          ? query(collection(db, 'sources', sourceId, 'documents'), limit(40))
          : query(
              collection(db, 'sources', sourceId, 'documents'),
              where('isPublicPreview', '==', true),
              limit(40)
            );
        const snap = await getDocs(q);
        return snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SourceDocument, 'id'>),
        }));
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, `sources/${sourceId}/documents`);
      }
    },
    [isAdmin, hasEntitlement, user]
  );

  const downloadPurchasedSource = useCallback(
    async (source: SourceProduct) => {
      if (!user) throw new Error('Sign in required.');
      try {
        const snap = await getDoc(doc(db, 'sourcePayloads', source.id));
        if (!snap.exists()) {
          throw new Error('Source package archive was not found.');
        }
        const payload = snap.data() as SourcePayload;
        if (payload.contentBase64) {
          downloadBase64File(
            payload.contentBase64,
            payload.fileName || source.sourceFileName,
            payload.mimeType || source.sourceFileType
          );
          showNotice(`Downloading ${payload.fileName || source.sourceFileName}`);
        } else if (payload.externalDownloadUrl && isSafeHttpsUrl(payload.externalDownloadUrl)) {
          const link = document.createElement('a');
          link.href = payload.externalDownloadUrl;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          document.body.appendChild(link);
          link.click();
          link.remove();
        } else if (payload.externalDownloadUrl) {
          throw new Error('External download link blocked because it does not use https://.');
        } else {
          const fallbackManifest = `Source Store Package: ${source.title}\nVersion: ${source.version}\nLicense: ${source.licenseType}\n`;
          downloadBase64File(textToBase64(fallbackManifest), `${source.id}-manifest.txt`, 'text/plain');
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `sourcePayloads/${source.id}`);
      }
    },
    [user, showNotice]
  );

  const updateStoreSettings = useCallback(
    async (patch: Partial<StoreSettings>) => {
      if (!user || !isAdmin) throw new Error('Admin privileges required.');
      const next: StoreSettings = {
        ...settings,
        ...patch,
        updatedBy: (user.email || user.uid).slice(0, 128),
      };
      try {
        await setDoc(doc(db, 'storeSettings', 'main'), {
          ...next,
          updatedAt: serverTimestamp(),
        });
        showNotice('Store settings saved.');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'storeSettings/main');
      }
    },
    [user, isAdmin, settings, showNotice]
  );

  const approveSellerOrder = useCallback(
    async (order: SellerServiceOrder, nextStatus: 'completed' | 'revoked') => {
      if (!isAdmin) throw new Error('Admin privileges required.');
      const batch = writeBatch(db);
      batch.update(doc(db, 'sellerOrders', order.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', order.userId), {
        isSeller: nextStatus === 'completed',
        sellerStatus: nextStatus === 'completed' ? 'active' : 'suspended',
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'sellers', order.userId), {
        status: nextStatus === 'completed' ? 'active' : 'suspended',
        updatedAt: serverTimestamp(),
      });
      try {
        await batch.commit();
        showNotice(`Seller access ${nextStatus === 'completed' ? 'activated' : 'revoked'} for ${order.studioName}.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `sellerOrders/${order.id}`);
      }
    },
    [isAdmin, showNotice]
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, status: SourceOrder['status']) => {
      if (!isAdmin) throw new Error('Admin privileges required.');
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          status,
          updatedAt: serverTimestamp(),
        });
        showNotice(`Order updated to ${status}.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
      }
    },
    [isAdmin, showNotice]
  );

  const saveStoreDocument = useCallback(
    async (docItem: Omit<StoreDocument, 'createdAt' | 'updatedAt' | 'updatedBy'>) => {
      if (!user || !isAdmin) throw new Error('Admin privileges required.');
      const docId = docItem.id || createDocId('stdoc');
      const existingSnap = await getDoc(doc(db, 'storeDocuments', docId));
      try {
        if (existingSnap.exists()) {
          await updateDoc(doc(db, 'storeDocuments', docId), {
            title: docItem.title.trim().slice(0, 140),
            docType: docItem.docType,
            version: docItem.version.trim().slice(0, 24),
            summary: docItem.summary.trim().slice(0, 400),
            contentMarkdown: docItem.contentMarkdown.slice(0, 50000),
            published: docItem.published,
            updatedBy: (user.email || user.uid).slice(0, 128),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'storeDocuments', docId), {
            title: docItem.title.trim().slice(0, 140),
            docType: docItem.docType,
            version: docItem.version.trim().slice(0, 24),
            summary: docItem.summary.trim().slice(0, 400),
            contentMarkdown: docItem.contentMarkdown.slice(0, 50000),
            published: docItem.published,
            updatedBy: (user.email || user.uid).slice(0, 128),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        showNotice('Selling document saved.');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `storeDocuments/${docId}`);
      }
    },
    [user, isAdmin, showNotice]
  );

  const deleteStoreDocument = useCallback(
    async (docId: string) => {
      if (!isAdmin) throw new Error('Admin privileges required.');
      try {
        await deleteDoc(doc(db, 'storeDocuments', docId));
        showNotice('Store document deleted.');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `storeDocuments/${docId}`);
      }
    },
    [isAdmin, showNotice]
  );

  const addAdminByUid = useCallback(
    async (uid: string, email: string) => {
      if (!user || !isBootstrappedAdmin) {
        throw new Error('Primary Administrator access required to delegate admin roles.');
      }
      const cleanUid = uid.trim();
      const cleanEmail = email.trim().slice(0, 160);
      if (!cleanUid || !cleanEmail) throw new Error('Both UID and Email are required.');
      if (!/^[a-zA-Z0-9_-]{1,128}$/.test(cleanUid)) {
        throw new Error('Admin UID must contain only letters, numbers, hyphens, or underscores.');
      }
      try {
        await setDoc(doc(db, 'admins', cleanUid), {
          uid: cleanUid,
          email: cleanEmail,
          addedBy: (user.email || user.uid).slice(0, 128),
          createdAt: serverTimestamp(),
        });
        showNotice(`Admin access granted to ${cleanEmail}.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `admins/${cleanUid}`);
      }
    },
    [user, isBootstrappedAdmin, showNotice]
  );

  const removeAdminByUid = useCallback(
    async (uid: string) => {
      if (!isBootstrappedAdmin) {
        throw new Error('Primary Administrator access required to revoke admin roles.');
      }
      try {
        await deleteDoc(doc(db, 'admins', uid));
        showNotice('Admin record removed.');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `admins/${uid}`);
      }
    },
    [isBootstrappedAdmin, showNotice]
  );

  const runSeedCatalog = useCallback(async () => {
    if (!user || !isAdmin) throw new Error('Admin privileges required.');
    await seedInitialStoreData(user.uid, user.email || BOOTSTRAPPED_ADMIN_EMAIL);
    const removed = await purgeDemoSeedSources();
    showNotice(
      removed > 0
        ? `Store settings synced and ${removed} legacy demo listing(s) removed.`
        : 'Store settings, 1% commission, SSC wallet instructions, and policy documents synced.'
    );
  }, [user, isAdmin, showNotice]);

  void downloadTextFile;

  const value: StoreContextValue = {
    authReady,
    user,
    userProfile,
    coinBalanceSSC,
    isAdmin,
    isActiveSeller,
    settings,
    sources,
    allAdminSources,
    mySellerSources,
    storeDocuments,
    allAdminStoreDocuments,
    entitlements,
    myOrders,
    mySellerSales,
    allAdminOrders,
    mySellerOrders,
    allAdminSellerOrders,
    allAdminSellers,
    myCoinTopUps,
    allAdminCoinTopUps,
    myCoinWithdrawals,
    allAdminCoinWithdrawals,
    adminRecords,
    bagIds,
    isBagOpen,
    setIsBagOpen,
    isWalletOpen,
    setIsWalletOpen,
    addToBag,
    removeFromBag,
    clearBag,
    signInWithGoogle,
    logout,
    hasEntitlement,
    getEntitlement,
    purchaseSources,
    purchaseSellerService,
    initiateWaveDeposit,
    verifyWaveDeposit,
    reviewCoinTopUp,
    requestCoinWithdrawal,
    disburseWithdrawalViaPayGate,
    reviewCoinWithdrawal,
    adjustUserCoinBalance,
    saveSourcePackage,
    updateSourceQuick,
    setSourceVerification,
    deleteSourcePackage,
    fetchSourceDocuments,
    downloadPurchasedSource,
    updateStoreSettings,
    approveSellerOrder,
    updateOrderStatus,
    saveStoreDocument,
    deleteStoreDocument,
    addAdminByUid,
    removeAdminByUid,
    runSeedCatalog,
    isFirestoreSeeded,
    notice,
    clearNotice,
    showNotice,
    language,
    setLanguage,
    t,
    cookieConsent,
    isCookieModalOpen,
    setIsCookieModalOpen,
    acceptAllCookies,
    rejectOptionalCookies,
    saveCustomCookies,
    notificationChoice,
    allowNotifications,
    denyNotifications,
    sourceNotifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    latestSourceAlert,
    dismissLatestSourceAlert,
    confirmState,
    requestConfirm,
    resolveConfirm,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
