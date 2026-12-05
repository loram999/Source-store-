import { deleteDoc, doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import {
  DEFAULT_SELLER_SERVICE_PRICE_KS,
  OperationType,
  db,
  handleFirestoreError,
} from './firebase';
import type { StoreDocType, StoreDocument, StoreSettings } from '../types';

export const HERO_IMAGE_PATH = '/src/assets/images/hero_source_vault_1796458471570.jpg';

export const LEGACY_DEMO_SOURCE_IDS = [
  'src_monolith_commerce',
  'src_studio_saas_core',
  'src_minimal_mobile_shell',
  'src_api_gateway_ledger',
] as const;

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  sellerServicePriceKs: DEFAULT_SELLER_SERVICE_PRICE_KS,
  commissionPercent: 1,
  currencyLabel: 'SSC',
  storeTagline: 'Curated Source Architecture',
  paymentInstructions:
    'Wave Pay Only (Automated PayGate Verification) · 1 SSC = 1 MMK · Request a live Wave receiver account, transfer MMK, and verify with your Trx ID.',
  topUpNumber: 'Wave PayGate',
  topUpAccountName: 'Wave Pay Automated',
  autoApproveSellerService: true,
  updatedBy: 'system',
};

export const CURATED_STORE_DOCUMENTS: Omit<StoreDocument, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'doc_standard_license',
    title: 'Standard Commercial Source License',
    docType: 'standard-license' as StoreDocType,
    version: '2.1',
    summary: 'Grants single-entity commercial deployment rights for web, mobile, and SaaS applications.',
    published: true,
    updatedBy: 'Source Store Legal',
    contentMarkdown: `# Standard Commercial Source License (v2.1)

## 1. Permitted Usage
- Install, customize, and deploy the Source Package in an unlimited number of end-products owned by you or a single client organization.
- Modify architecture, UI components, and server modules for proprietary production deployments.

## 2. Restrictions
- You may not redistribute, resell, sublicense, or publish the raw Source Package as a competing template, boilerplate, or UI kit.
- License keys issued upon checkout are bound to the purchasing Google account.

## 3. Updates & Documentation
- Every purchase includes permanent access to attached setup guides, changelogs, and architecture specifications.`,
  },
  {
    id: 'doc_seller_agreement',
    title: 'Seller Service Agreement & Revenue Terms',
    docType: 'seller-agreement' as StoreDocType,
    version: '1.6',
    summary: 'Governs instant public listing, Verified vs Unverified badges, 1% commission, and SSC cash-out.',
    published: true,
    updatedBy: 'Source Store Operations',
    contentMarkdown: `# Seller Service Agreement (v1.6)

## 1. Seller Service Activation
- Creators must hold an active Seller Service pass (default 35,000 SSC, 1 SSC = 1 MMK) before publishing packages.
- All uploads go Public immediately with an **Unverified** badge until audited by an Admin.

## 2. Verified vs. Unverified Rules
- **Unverified** packages can have their base SSC price edited or be deleted by the Seller at any time.
- Once an Admin downloads, audits, and marks a package **Verified**, its base SSC price and deletion are locked to protect buyers; Sellers may still run **Discounts (%)** on Verified listings.

## 3. Commission & SSC Withdrawal
- Platform commission is **1%** per completed SSC sale. Sellers receive **99%** directly in SSC Coin balance.
- Active Sellers may withdraw earned SSC Coins back to MMK (1 SSC = 1 MMK) via **Wave Pay** inside Seller Studio.`,
  },
  {
    id: 'doc_submission_standard',
    title: 'Source Submission & Documentation Standard',
    docType: 'submission-standard' as StoreDocType,
    version: '1.2',
    summary: 'Technical checklist for packaging source archives, environment templates, and optional previews.',
    published: true,
    updatedBy: 'Source Store Engineering',
    contentMarkdown: `# Source Submission & Documentation Standard (v1.2)

## 1. Archive Hygiene
- Exclude \`node_modules\`, \`.env\` secrets, and build caches from uploaded packages.
- Always include \`.env.example\`, \`package.json\` / dependency lockfile, and clear build scripts.

## 2. Selling Documents
- Attach a Setup & Deployment Guide (\`readme\`), License Terms (\`license\`), and Changelog (\`changelog\`).

## 3. Optional Previews
- Screenshots and live preview URLs are optional; packages without preview media are presented with a clean architectural specification card.`,
  },
  {
    id: 'doc_buyer_protection',
    title: 'Buyer Protection & SSC Coin Policy',
    docType: 'buyer-protection' as StoreDocType,
    version: '1.2',
    summary: 'Explains 1 SSC = 1 MMK top-ups via Wave Pay, seller withdrawals, and verified badges.',
    published: true,
    updatedBy: 'Source Store Trust & Safety',
    contentMarkdown: `# Buyer Protection & SSC Coin Policy (v1.2)

## 1. SSC Coin Wallet (1 SSC = 1 MMK)
- Top up SSC via **Wave Pay** inside the SSC Wallet by requesting a live deposit account and verifying with your Wave Pay transaction ID / last 5 digits.
- Verified Wave Pay transfers are recorded cleanly and credited to your SSC wallet.

## 2. Verified vs. Unverified Packages
- **Verified** badges confirm an Admin downloaded and inspected the source archive.`,
  },
];

export async function seedInitialStoreData(adminUid: string, adminEmail: string): Promise<void> {
  const existingChecks = await Promise.all(
    CURATED_STORE_DOCUMENTS.map(async (storeDoc) => {
      try {
        const snap = await getDoc(doc(db, 'storeDocuments', storeDoc.id));
        return { id: storeDoc.id, exists: snap.exists() };
      } catch {
        return { id: storeDoc.id, exists: false };
      }
    })
  );
  const existingMap = new Map(existingChecks.map((item) => [item.id, item.exists]));

  const batch = writeBatch(db);

  batch.set(
    doc(db, 'storeSettings', 'main'),
    {
      ...DEFAULT_STORE_SETTINGS,
      updatedBy: adminEmail || adminUid,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  for (const storeDoc of CURATED_STORE_DOCUMENTS) {
    const docRef = doc(db, 'storeDocuments', storeDoc.id);
    if (existingMap.get(storeDoc.id)) {
      batch.update(docRef, {
        title: storeDoc.title,
        docType: storeDoc.docType,
        version: storeDoc.version,
        summary: storeDoc.summary,
        contentMarkdown: storeDoc.contentMarkdown,
        published: storeDoc.published,
        updatedBy: adminEmail || adminUid,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(docRef, {
        title: storeDoc.title,
        docType: storeDoc.docType,
        version: storeDoc.version,
        summary: storeDoc.summary,
        contentMarkdown: storeDoc.contentMarkdown,
        published: storeDoc.published,
        updatedBy: adminEmail || adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedInitialStoreData');
  }
}

export async function purgeDemoSeedSources(): Promise<number> {
  let removed = 0;
  for (const demoId of LEGACY_DEMO_SOURCE_IDS) {
    try {
      const ref = doc(db, 'sources', demoId);
      const snap = await getDoc(ref);
      if (snap.exists() && Number(snap.data().salesCount || 0) === 0) {
        await deleteDoc(ref);
        try {
          await deleteDoc(doc(db, 'sourcePayloads', demoId));
        } catch {
          // ignore if payload does not exist
        }
        removed += 1;
      }
    } catch {
      // ignore if unauthorized or already deleted
    }
  }
  return removed;
}
