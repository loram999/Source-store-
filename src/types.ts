import type { Timestamp } from 'firebase/firestore';

export const SOURCE_CATEGORIES = [
  'Web Architecture',
  'SaaS Boilerplate',
  'E-Commerce & POS',
  'Mobile Kit (iOS/Android)',
  'Flutter & React Native',
  'AI & Automation',
  'Admin & Dashboard',
  'API & Microservices',
  'Design System & UI Kit',
  'Landing & Portfolio',
  'CMS & Blog Engine',
  'Game & Interactive',
  'Bot & Telegram Tools',
  'Desktop & CLI Tools',
] as const;

export type SourceCategory =
  | (typeof SOURCE_CATEGORIES)[number]
  | 'Mobile Kit'
  | 'Design System'
  | 'API & Backend'
  | 'UI Kit';

export type LicenseType =
  | 'Standard Commercial'
  | 'Extended Enterprise'
  | 'MIT Open Core'
  | 'Single Project';

export type SellerStatus = 'none' | 'pending' | 'active' | 'suspended';

export type VerificationStatus = 'verified' | 'unverified';

export type PaymentMethod =
  | 'SSC Coin'
  | 'KBZPay'
  | 'WavePay'
  | 'CB Pay'
  | 'Bank Transfer'
  | 'Store Credit';

export type SourceDocType = 'license' | 'readme' | 'changelog' | 'architecture' | 'terms' | 'other';

export type StoreDocType =
  | 'seller-agreement'
  | 'standard-license'
  | 'enterprise-license'
  | 'buyer-protection'
  | 'submission-standard'
  | 'payout-policy';

export interface StoreSettings {
  sellerServicePriceKs: number;
  commissionPercent: number;
  currencyLabel: string;
  storeTagline: string;
  paymentInstructions: string;
  topUpNumber: string;
  topUpAccountName: string;
  autoApproveSellerService: boolean;
  updatedBy: string;
  updatedAt?: Timestamp | Date;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  coinBalanceSSC: number;
  isSeller: boolean;
  sellerStatus: SellerStatus;
  sellerOrderId?: string;
  lastOrderId?: string;
  lastTopUpId?: string;
  lastWithdrawalId?: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface SellerProfile {
  uid: string;
  displayName: string;
  studioName: string;
  bio: string;
  status: 'pending' | 'active' | 'suspended';
  sellerOrderId: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface SourceProduct {
  id: string;
  title: string;
  category: SourceCategory;
  tagline: string;
  description: string;
  priceKs: number;
  discountPercent: number;
  version: string;
  techStack: string[];
  licenseType: LicenseType;
  isNew: boolean;
  published: boolean;
  approvalStatus: 'approved' | 'pending' | 'rejected';
  verificationStatus: VerificationStatus;
  sellerId: string;
  sellerName: string;
  previewImageUrl: string;
  livePreviewUrl: string;
  previewNotes: string;
  sourceFileName: string;
  sourceFileSizeBytes: number;
  sourceFileType: string;
  sourceDeliveryMode: 'inline' | 'url';
  hasPayload: boolean;
  documentsCount: number;
  salesCount: number;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface SourcePayload {
  sourceId: string;
  sellerId: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  contentBase64: string;
  externalDownloadUrl: string;
  checksumSha256: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface SourceDocument {
  id: string;
  sourceId: string;
  sellerId: string;
  title: string;
  docType: SourceDocType;
  summary: string;
  contentMarkdown: string;
  attachmentName: string;
  attachmentBase64: string;
  isPublicPreview: boolean;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface StoreDocument {
  id: string;
  title: string;
  docType: StoreDocType;
  version: string;
  summary: string;
  contentMarkdown: string;
  published: boolean;
  updatedBy: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface SourceOrder {
  id: string;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  sourceId: string;
  sourceTitle: string;
  sellerId: string;
  amountKs: number;
  commissionKs: number;
  sellerNetKs: number;
  paymentMethod: PaymentMethod;
  paymentReference: string;
  licenseKey: string;
  status: 'completed' | 'pending' | 'refunded';
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface Entitlement {
  id: string;
  userId: string;
  sourceId: string;
  orderId: string;
  licenseKey: string;
  grantedAt?: Timestamp | Date;
}

export interface SellerServiceOrder {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  studioName: string;
  amountKs: number;
  paymentMethod: Exclude<PaymentMethod, 'Store Credit'>;
  paymentReference: string;
  status: 'completed' | 'pending' | 'revoked';
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface CoinTopUp {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  amountSSC: number;
  paymentMethod: 'KBZPay' | 'WavePay';
  paymentReference: string;
  senderPhone: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface CoinWithdrawal {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  studioName: string;
  amountSSC: number;
  paymentMethod: 'KBZPay' | 'WavePay';
  accountNumber: string;
  accountName: string;
  payoutReference: string;
  status: 'pending' | 'paid' | 'rejected';
  reviewedBy: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface AdminRecord {
  uid: string;
  email: string;
  addedBy: string;
  createdAt?: Timestamp | Date;
}

export interface SourceNotificationItem {
  id: string;
  sourceId: string;
  title: string;
  category: SourceCategory;
  effectivePriceSSC: number;
  sellerName: string;
  createdAtMs: number;
  read: boolean;
}

export type AppView = 'catalog' | 'documents' | 'seller' | 'library' | 'admin';
