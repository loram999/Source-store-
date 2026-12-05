import React, { useEffect, useState } from 'react';
import { Check, Database, Download, Edit3, Plus, ShieldCheck, Trash2, Upload, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { computeEffectivePriceSSC, formatSSC, formatTimestamp } from '../lib/format';
import { getReadableErrorMessage } from '../lib/security';
import { SourceFormModal } from './SourceFormModal';
import type { SourceProduct, StoreDocType, StoreDocument } from '../types';

type AdminTab =
  | 'overview'
  | 'sources'
  | 'topups'
  | 'withdrawals'
  | 'sellers'
  | 'documents'
  | 'orders';

const STORE_DOC_TYPES: { value: StoreDocType; label: string }[] = [
  { value: 'standard-license', label: 'Standard License' },
  { value: 'enterprise-license', label: 'Enterprise License' },
  { value: 'seller-agreement', label: 'Seller Agreement' },
  { value: 'submission-standard', label: 'Submission Standard' },
  { value: 'buyer-protection', label: 'Buyer Protection' },
  { value: 'payout-policy', label: 'Payout Policy' },
];

export function AdminView() {
  const {
    isAdmin,
    settings,
    allAdminSources,
    allAdminStoreDocuments,
    allAdminOrders,
    allAdminSellerOrders,
    allAdminSellers,
    allAdminCoinTopUps,
    allAdminCoinWithdrawals,
    adminRecords,
    updateStoreSettings,
    updateSourceQuick,
    setSourceVerification,
    downloadPurchasedSource,
    deleteSourcePackage,
    approveSellerOrder,
    reviewCoinTopUp,
    disburseWithdrawalViaPayGate,
    reviewCoinWithdrawal,
    adjustUserCoinBalance,
    updateOrderStatus,
    saveStoreDocument,
    deleteStoreDocument,
    addAdminByUid,
    removeAdminByUid,
    runSeedCatalog,
    isFirestoreSeeded,
    showNotice,
    requestConfirm,
    t,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sourceModalOpen, setSourceModalOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<SourceProduct | null>(null);
  const [inspectingId, setInspectingId] = useState<string | null>(null);
  const [payoutRefs, setPayoutRefs] = useState<Record<string, string>>({});

  // Store Settings state
  const [sellerPriceInput, setSellerPriceInput] = useState(String(settings.sellerServicePriceKs));
  const [commissionInput, setCommissionInput] = useState(String(settings.commissionPercent));
  const [topUpNumberInput, setTopUpNumberInput] = useState(settings.topUpNumber || 'Wave PayGate');
  const [topUpAccountInput, setTopUpAccountInput] = useState(
    settings.topUpAccountName || 'Wave Pay Automated'
  );
  const [taglineInput, setTaglineInput] = useState(settings.storeTagline);
  const [paymentInstrInput, setPaymentInstrInput] = useState(settings.paymentInstructions);
  const [autoApproveInput, setAutoApproveInput] = useState(settings.autoApproveSellerService);
  const [savingSettings, setSavingSettings] = useState(false);

  // Quick price editor state
  const [priceEdits, setPriceEdits] = useState<Record<string, string>>({});

  // Manual SSC Credit state
  const [creditTarget, setCreditTarget] = useState('');
  const [creditAmount, setCreditAmount] = useState('35000');
  const [adjustingCredit, setAdjustingCredit] = useState(false);

  // Store Document editor state
  const [docFormOpen, setDocFormOpen] = useState(false);
  const [editingDocId, setEditingDocId] = useState('');
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState<StoreDocType>('standard-license');
  const [docVersion, setDocVersion] = useState('1.0');
  const [docSummary, setDocSummary] = useState('');
  const [docMarkdown, setDocMarkdown] = useState('');
  const [docPublished, setDocPublished] = useState(true);

  // Admin registry inputs
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');

  useEffect(() => {
    setSellerPriceInput(String(settings.sellerServicePriceKs));
    setCommissionInput(String(settings.commissionPercent));
    setTopUpNumberInput(settings.topUpNumber || 'Wave PayGate');
    setTopUpAccountInput(settings.topUpAccountName || 'Wave Pay Automated');
    setTaglineInput(settings.storeTagline);
    setPaymentInstrInput(settings.paymentInstructions);
    setAutoApproveInput(settings.autoApproveSellerService);
  }, [settings]);

  if (!isAdmin) {
    return (
      <div className="max-w-[1200px] mx-auto px-6 py-20 text-center">
        <p className="text-[15px] text-[#636262]">{t.admin.accessRequired}</p>
      </div>
    );
  }

  const totalSourceRevenueSSC = allAdminOrders
    .filter((o) => o.status === 'completed')
    .reduce((sum, o) => sum + o.amountKs, 0);

  const totalCommissionSSC = allAdminOrders
    .filter((o) => o.status === 'completed')
    .reduce((sum, o) => sum + (Number(o.commissionKs) || 0), 0);

  const totalSellerPassRevenueSSC = allAdminSellerOrders
    .filter((o) => o.status === 'completed')
    .reduce((sum, o) => sum + o.amountKs, 0);

  const pendingTopUpsCount = allAdminCoinTopUps.filter((c) => c.status === 'pending').length;
  const pendingWithdrawalsCount = allAdminCoinWithdrawals.filter(
    (w) => w.status === 'pending'
  ).length;

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextFee = Math.max(0, Number(sellerPriceInput) || 0);
    const nextCommission = Math.min(90, Math.max(0, Number(commissionInput) || 0));
    const confirmed = await requestConfirm({
      title: 'Save Store & Seller Settings',
      message: 'Apply these global marketplace pricing, commission, and payment settings?',
      details: [
        { label: 'Seller Service Fee', value: formatSSC(nextFee) },
        { label: 'Platform Commission', value: `${nextCommission}%` },
        {
          label: 'Wave Top-Up Channel',
          value: `${topUpNumberInput.trim() || 'Wave PayGate'} (${topUpAccountInput.trim() || 'Wave Pay Automated'})`,
        },
        { label: 'Auto-Approve Seller', value: autoApproveInput ? 'Enabled' : 'Manual Admin Review' },
      ],
      confirmLabel: t.admin.saveSellerPricing,
    });
    if (!confirmed) return;

    setSavingSettings(true);
    try {
      await updateStoreSettings({
        sellerServicePriceKs: nextFee,
        commissionPercent: nextCommission,
        topUpNumber: topUpNumberInput.trim() || 'Wave PayGate',
        topUpAccountName: topUpAccountInput.trim() || 'Wave Pay Automated',
        storeTagline: taglineInput.trim() || 'Curated Source Architecture',
        paymentInstructions: paymentInstrInput.trim(),
        autoApproveSellerService: autoApproveInput,
      });
    } catch (err) {
      showNotice(getReadableErrorMessage(err, 'Failed to save settings.'), 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleRunSyncPolicies = async () => {
    const confirmed = await requestConfirm({
      title: 'Sync Store Settings & Policies',
      message:
        'Sync default 35,000 SSC Seller Service configuration, 1% commission, Wave Pay instructions, and official legal documents?',
      confirmLabel: 'Sync Store Settings',
    });
    if (!confirmed) return;
    await runSeedCatalog();
  };

  const handleQuickPriceSave = async (src: SourceProduct, nextPrice: number) => {
    const cleanPrice = Math.max(0, nextPrice);
    const confirmed = await requestConfirm({
      title: 'Update Source Base Price',
      message: 'Save this new base SSC price for the selected source package?',
      details: [
        { label: 'Source', value: src.title },
        { label: 'Previous Price', value: formatSSC(src.priceKs) },
        { label: 'New Price', value: formatSSC(cleanPrice) },
      ],
      confirmLabel: 'Save Price',
    });
    if (!confirmed) return;
    await updateSourceQuick(src.id, { priceKs: cleanPrice });
  };

  const handleToggleVerification = async (src: SourceProduct) => {
    const nextStatus = src.verificationStatus === 'verified' ? 'unverified' : 'verified';
    const confirmed = await requestConfirm({
      title: nextStatus === 'verified' ? 'Mark Source Verified' : 'Revert to Unverified',
      message:
        nextStatus === 'verified'
          ? 'Marking this source Verified locks seller price changes and deletion while displaying the Verified badge in the catalog.'
          : 'Revert this source package back to Unverified status?',
      details: [
        { label: 'Source', value: src.title },
        { label: 'Author', value: src.sellerName },
        { label: 'Target Status', value: nextStatus.toUpperCase() },
      ],
    });
    if (!confirmed) return;
    await setSourceVerification(src.id, nextStatus);
  };

  const handleTogglePublished = async (src: SourceProduct) => {
    const nextPublished = !src.published;
    const confirmed = await requestConfirm({
      title: nextPublished ? 'Publish Source Publicly' : 'Hide Source Listing',
      message: nextPublished
        ? 'Make this source package publicly visible in the catalog?'
        : 'Hide this source package from the public catalog?',
      details: [
        { label: 'Source', value: src.title },
        { label: 'Visibility', value: nextPublished ? 'Public' : 'Hidden' },
      ],
    });
    if (!confirmed) return;
    await updateSourceQuick(src.id, { published: nextPublished });
  };

  const handleDeleteSourceAdmin = async (src: SourceProduct) => {
    const confirmed = await requestConfirm({
      title: 'Delete Source Package',
      message:
        'Permanently delete this source package, its protected payload, and all bundled selling documents?',
      details: [
        { label: 'Source', value: src.title },
        { label: 'Author', value: src.sellerName },
      ],
      tone: 'danger',
      confirmLabel: 'Delete Source',
    });
    if (!confirmed) return;
    await deleteSourcePackage(src);
  };

  const handleInspectDownload = async (src: SourceProduct) => {
    setInspectingId(src.id);
    try {
      await downloadPurchasedSource(src);
    } catch (err) {
      showNotice(getReadableErrorMessage(err, 'Unable to download source file.'), 'error');
    } finally {
      setInspectingId(null);
    }
  };

  const openDocEditor = (docItem?: StoreDocument) => {
    if (docItem) {
      setEditingDocId(docItem.id);
      setDocTitle(docItem.title);
      setDocType(docItem.docType);
      setDocVersion(docItem.version);
      setDocSummary(docItem.summary);
      setDocMarkdown(docItem.contentMarkdown);
      setDocPublished(docItem.published);
    } else {
      setEditingDocId('');
      setDocTitle('');
      setDocType('standard-license');
      setDocVersion('1.0');
      setDocSummary('');
      setDocMarkdown('');
      setDocPublished(true);
    }
    setDocFormOpen(true);
  };

  const handleSaveStoreDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    const confirmed = await requestConfirm({
      title: editingDocId ? 'Update Selling Document' : 'Save New Selling Document',
      message: 'Publish or update this official Source Store selling document?',
      details: [
        { label: 'Title', value: docTitle.trim() },
        { label: 'Type / Version', value: `${docType} · v${docVersion}` },
        { label: 'Status', value: docPublished ? 'Published' : 'Draft' },
      ],
      confirmLabel: 'Save Document',
    });
    if (!confirmed) return;

    await saveStoreDocument({
      id: editingDocId,
      title: docTitle,
      docType,
      version: docVersion,
      summary: docSummary,
      contentMarkdown: docMarkdown,
      published: docPublished,
    });
    setDocFormOpen(false);
  };

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'overview', label: t.admin.tabOverview },
    { id: 'sources', label: t.admin.tabSources },
    {
      id: 'topups',
      label: pendingTopUpsCount > 0 ? `${t.admin.tabTopUps} (${pendingTopUpsCount})` : t.admin.tabTopUps,
    },
    {
      id: 'withdrawals',
      label:
        pendingWithdrawalsCount > 0
          ? `${t.admin.tabWithdrawals} (${pendingWithdrawalsCount})`
          : t.admin.tabWithdrawals,
    },
    { id: 'sellers', label: t.admin.tabSellers },
    { id: 'documents', label: t.admin.tabDocuments },
    { id: 'orders', label: t.admin.tabOrders },
  ];

  return (
    <div className="bg-[#ffffff] min-h-[75vh]">
      {/* Dark Admin Header */}
      <section className="bg-[#333333] text-[#ffffff] py-12">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <p className="text-[12px] tracking-[0.12em] uppercase text-[#afafaf]">
              {t.admin.kicker}
            </p>
            <h1 className="font-display-serif text-[38px] leading-[1.1] tracking-[0.06em]">
              {t.admin.title}
            </h1>
            <p className="text-[14px] text-[#dddddd]">{t.admin.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {!isFirestoreSeeded && (
              <button
                type="button"
                onClick={() => void handleRunSyncPolicies()}
                className="ss-btn-outline-dark"
              >
                <Database className="w-4 h-4" />
                <span>{t.admin.initCatalog}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setEditingSource(null);
                setSourceModalOpen(true);
              }}
              className="ss-btn-outline-dark"
            >
              <Upload className="w-4 h-4" />
              <span>{t.admin.uploadSource}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Admin Sub-Navigation */}
      <div className="border-b border-[#dddddd] bg-[#f5f5f5]">
        <div className="max-w-[1200px] mx-auto px-6 flex items-center gap-2 overflow-x-auto py-3">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 text-[13px] rounded-[2px] whitespace-nowrap cursor-pointer border transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#333333] text-[#ffffff] border-[#333333] font-bold'
                  : 'bg-[#ffffff] text-[#3a3a3a] border-[#dddddd] hover:border-[#3a3a3a]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-[1200px] mx-auto px-6 py-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-[#f5f5f5] border border-[#e5e5e5] p-6">
                <p className="text-[12px] uppercase tracking-[0.08em] text-[#636262]">
                  {t.admin.sourceSalesVol}
                </p>
                <p className="font-display-serif text-[34px] text-[#333232] mt-2 tabular-nums">
                  {formatSSC(totalSourceRevenueSSC)}
                </p>
                <p className="text-[12px] text-[#636262] mt-1 tabular-nums">
                  {settings.commissionPercent}% Commission: {formatSSC(totalCommissionSSC)}
                </p>
              </div>
              <div className="bg-[#f5f5f5] border border-[#e5e5e5] p-6">
                <p className="text-[12px] uppercase tracking-[0.08em] text-[#636262]">
                  {t.admin.sellerServiceRev}
                </p>
                <p className="font-display-serif text-[34px] text-[#333232] mt-2 tabular-nums">
                  {formatSSC(totalSellerPassRevenueSSC)}
                </p>
              </div>
              <div className="bg-[#f5f5f5] border border-[#e5e5e5] p-6">
                <p className="text-[12px] uppercase tracking-[0.08em] text-[#636262]">
                  {t.admin.totalSources}
                </p>
                <p className="font-display-serif text-[34px] text-[#333232] mt-2 tabular-nums">
                  {allAdminSources.length}
                </p>
                <p className="text-[12px] text-[#636262] mt-1 tabular-nums">
                  Verified:{' '}
                  {allAdminSources.filter((s) => s.verificationStatus === 'verified').length} ·
                  Unverified:{' '}
                  {allAdminSources.filter((s) => s.verificationStatus !== 'verified').length}
                </p>
              </div>
              <div className="bg-[#f5f5f5] border border-[#e5e5e5] p-6">
                <p className="text-[12px] uppercase tracking-[0.08em] text-[#636262]">
                  {t.admin.activeSellerFee}
                </p>
                <p className="font-display-serif text-[34px] text-[#333232] mt-2 tabular-nums">
                  {formatSSC(settings.sellerServicePriceKs)}
                </p>
                <p className="text-[12px] text-[#636262] mt-1">
                  Pending Top-Ups: {pendingTopUpsCount} · Withdrawals: {pendingWithdrawalsCount}
                </p>
              </div>
            </div>

            <div className="border border-[#e5e5e5] p-6 bg-[#ffffff] flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-[16px] font-bold text-[#3a3a3a]">
                  Store Settings &amp; Official Policies
                </h2>
                <p className="text-[13px] text-[#636262]">
                  Sync default 35,000 SSC Seller Service settings, 1% commission, Wave Pay
                  instructions, and official legal documents (no demo products).
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleRunSyncPolicies()}
                className="ss-btn-outline"
              >
                <Database className="w-4 h-4" />
                <span>Sync Store Settings &amp; Policies</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: SOURCES, DOWNLOAD AUDIT & VERIFICATION */}
        {activeTab === 'sources' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display-serif text-[28px] text-[#333232]">
                  Source Inventory & Verification ({allAdminSources.length})
                </h2>
                <p className="text-[13px] text-[#636262]">
                  Download seller source packages to inspect code quality, toggle Verified status,
                  and adjust SSC base prices or discounts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingSource(null);
                  setSourceModalOpen(true);
                }}
                className="ss-btn-outline"
              >
                <Plus className="w-4 h-4" />
                <span>Upload Source Package</span>
              </button>
            </div>

            <div className="overflow-x-auto border border-[#e5e5e5]">
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#f5f5f5] border-b border-[#e5e5e5] text-[12px] uppercase tracking-[0.08em] text-[#636262]">
                  <tr>
                    <th className="py-3.5 px-4">Source Package</th>
                    <th className="py-3.5 px-4">Author</th>
                    <th className="py-3.5 px-4">Base Price (SSC)</th>
                    <th className="py-3.5 px-4">Verification</th>
                    <th className="py-3.5 px-4">Visibility</th>
                    <th className="py-3.5 px-4 text-right">Audit & Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5e5e5] text-[14px]">
                  {allAdminSources.map((src) => {
                    const editedPrice = priceEdits[src.id] ?? String(src.priceKs);
                    const isVerified = src.verificationStatus === 'verified';
                    const effPrice = computeEffectivePriceSSC(src.priceKs, src.discountPercent);
                    return (
                      <tr key={src.id}>
                        <td className="py-4 px-4">
                          <div className="font-bold text-[#3a3a3a]">{src.title}</div>
                          <div className="text-[12px] text-[#636262]">
                            {src.category} · v{src.version} · {src.sourceFileName}
                          </div>
                        </td>
                        <td className="py-4 px-4 text-[#636262]">{src.sellerName}</td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={0}
                              step={500}
                              value={editedPrice}
                              onChange={(e) =>
                                setPriceEdits((prev) => ({
                                  ...prev,
                                  [src.id]: e.target.value,
                                }))
                              }
                              className="w-[110px] border border-[#cccccc] px-2.5 py-1 text-[13px] tabular-nums"
                            />
                            {editedPrice !== String(src.priceKs) && (
                              <button
                                type="button"
                                onClick={() =>
                                  void handleQuickPriceSave(src, Number(editedPrice) || 0)
                                }
                                className="text-[12px] font-bold underline cursor-pointer"
                              >
                                Save
                              </button>
                            )}
                          </div>
                          {src.discountPercent > 0 && (
                            <div className="text-[11px] text-[#636262] mt-1 tabular-nums">
                              -{src.discountPercent}% · Net {formatSSC(effPrice)}
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-4">
                          <button
                            type="button"
                            onClick={() => void handleToggleVerification(src)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px] border rounded-[2px] cursor-pointer ${
                              isVerified
                                ? 'bg-[#333333] text-[#ffffff] border-[#333333] font-bold'
                                : 'bg-[#ffffff] text-[#636262] border-[#cccccc] hover:border-[#333333]'
                            }`}
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>{isVerified ? 'Verified' : 'Mark Verified'}</span>
                          </button>
                        </td>
                        <td className="py-4 px-4 text-[12px]">
                          <button
                            type="button"
                            onClick={() => void handleTogglePublished(src)}
                            className="underline cursor-pointer"
                          >
                            {src.published ? 'Public' : 'Hidden'}
                          </button>
                        </td>
                        <td className="py-4 px-4 text-right space-x-3 whitespace-nowrap">
                          <button
                            type="button"
                            disabled={inspectingId === src.id}
                            onClick={() => void handleInspectDownload(src)}
                            className="inline-flex items-center gap-1 text-[12px] font-bold text-[#3a3a3a] underline cursor-pointer"
                            title="Download archive to inspect source code before verifying"
                          >
                            <Download className="w-3.5 h-3.5" />
                            {inspectingId === src.id ? 'Fetching...' : 'Download'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSource(src);
                              setSourceModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1 text-[12px] underline cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteSourceAdmin(src)}
                            className="inline-flex items-center gap-1 text-[12px] text-[#636262] hover:text-[#3a3a3a] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: SSC COIN TOP-UPS */}
        {activeTab === 'topups' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8 space-y-4">
                <div>
                  <h2 className="font-display-serif text-[28px] text-[#333232]">
                    Wave Pay SSC Top-Up Requests ({allAdminCoinTopUps.length})
                  </h2>
                  <p className="text-[13px] text-[#636262]">
                    Deposits verified via Wave PayGate appear with &quot;PayGate-Verified&quot;.
                    Approving credits SSC Coins directly to the user&apos;s wallet.
                  </p>
                </div>

                {allAdminCoinTopUps.length === 0 ? (
                  <p className="text-[14px] text-[#636262]">No SSC top-up requests submitted yet.</p>
                ) : (
                  <div className="overflow-x-auto border border-[#e5e5e5]">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-[#f5f5f5] border-b border-[#e5e5e5] text-[12px] uppercase tracking-[0.08em] text-[#636262]">
                        <tr>
                          <th className="py-3 px-4">User</th>
                          <th className="py-3 px-4">Amount</th>
                          <th className="py-3 px-4">Channel & Ref</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e5e5e5] text-[13px]">
                        {allAdminCoinTopUps.map((req) => (
                          <tr key={req.id}>
                            <td className="py-3.5 px-4">
                              <div className="font-bold text-[#3a3a3a]">{req.userName}</div>
                              <div className="text-[12px] text-[#636262]">{req.userEmail}</div>
                              <div className="text-[11px] font-mono text-[#9f9f9f]">{req.userId}</div>
                            </td>
                            <td className="py-3.5 px-4 font-bold tabular-nums">
                              {formatSSC(req.amountSSC)}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="font-bold">{req.paymentMethod}</div>
                              <div className="text-[12px] text-[#636262]">
                                From: {req.senderPhone} · Ref: {req.paymentReference}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 uppercase text-[12px] font-bold">
                              {req.status}
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                              {req.status === 'pending' ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      void requestConfirm({
                                        title: 'Approve SSC Coin Top-Up',
                                        message:
                                          'Confirm that MMK payment was received? Approving will immediately credit SSC Coins to the user wallet.',
                                        details: [
                                          { label: 'User', value: `${req.userName} (${req.userEmail})` },
                                          { label: 'Credit Amount', value: formatSSC(req.amountSSC) },
                                          { label: 'Channel & Ref', value: `${req.paymentMethod} · ${req.paymentReference}` },
                                          { label: 'Sender Phone', value: req.senderPhone },
                                        ],
                                        confirmLabel: 'Approve & Credit SSC',
                                      }).then((ok) => {
                                        if (ok) void reviewCoinTopUp(req, 'approved');
                                      });
                                    }}
                                    className="inline-flex items-center gap-1 border border-[#333333] bg-[#333333] text-[#ffffff] px-2.5 py-1 text-[12px] cursor-pointer"
                                  >
                                    <Check className="w-3 h-3" />
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      void requestConfirm({
                                        title: 'Reject Top-Up Request',
                                        message: 'Reject this SSC Coin top-up submission without crediting coins?',
                                        details: [
                                          { label: 'User', value: `${req.userName} (${req.userEmail})` },
                                          { label: 'Amount', value: formatSSC(req.amountSSC) },
                                          { label: 'Ref', value: req.paymentReference },
                                        ],
                                        tone: 'danger',
                                        confirmLabel: 'Reject Top-Up',
                                      }).then((ok) => {
                                        if (ok) void reviewCoinTopUp(req, 'rejected');
                                      });
                                    }}
                                    className="inline-flex items-center gap-1 border border-[#cccccc] px-2.5 py-1 text-[12px] text-[#636262] hover:text-[#3a3a3a] cursor-pointer"
                                  >
                                    <X className="w-3 h-3" />
                                    Reject
                                  </button>
                                </>
                              ) : (
                                <span className="text-[12px] text-[#9f9f9f]">
                                  Reviewed {req.reviewedBy ? `by ${req.reviewedBy}` : ''}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const target = creditTarget.trim();
                  const delta = Math.round(Number(creditAmount) || 0);
                  if (!target || delta === 0) {
                    showNotice('Enter a valid email address (or UID) and non-zero SSC amount.', 'error');
                    return;
                  }
                  void requestConfirm({
                    title: 'Confirm SSC Coin Adjustment',
                    message: 'Apply this SSC Coin balance update to the specified user account?',
                    details: [
                      { label: 'User Email / UID', value: target },
                      { label: 'Adjustment', value: `${delta >= 0 ? '+' : ''}${formatSSC(delta)}` },
                    ],
                    tone: delta < 0 ? 'danger' : 'default',
                    confirmLabel: delta >= 0 ? 'Send SSC Coins' : 'Apply Deduction',
                  }).then(async (ok) => {
                    if (!ok) return;
                    setAdjustingCredit(true);
                    try {
                      await adjustUserCoinBalance(target, delta);
                      setCreditTarget('');
                    } catch (err) {
                      showNotice(
                        getReadableErrorMessage(err, 'Unable to update user SSC balance.'),
                        'error'
                      );
                    } finally {
                      setAdjustingCredit(false);
                    }
                  });
                }}
                className="lg:col-span-4 bg-[#f5f5f5] border border-[#dddddd] p-6 space-y-4 h-fit"
              >
                <div>
                  <p className="text-[11px] uppercase tracking-[0.1em] text-[#636262]">
                    Direct Wallet Control
                  </p>
                  <h3 className="font-display-serif text-[24px] text-[#333232]">
                    Send SSC by Email
                  </h3>
                  <p className="text-[12px] text-[#636262] mt-1">
                    Enter the user&apos;s Google email address (or Firebase UID). User must have signed in at least once.
                  </p>
                </div>
                <div>
                  <label className="block text-[12px] text-[#636262] mb-1">
                    User Email or UID *
                  </label>
                  <input
                    type="text"
                    required
                    value={creditTarget}
                    onChange={(e) => setCreditTarget(e.target.value)}
                    placeholder="user@gmail.com or Firebase UID"
                    className="ss-input text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#636262] mb-1">
                    Amount (+/- SSC) *
                  </label>
                  <input
                    type="number"
                    required
                    step={500}
                    value={creditAmount}
                    onChange={(e) => setCreditAmount(e.target.value)}
                    className="ss-input tabular-nums"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {[1000, 5000, 35000, 100000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setCreditAmount(String(preset))}
                        className="px-2 py-1 text-[11px] border border-[#cccccc] bg-[#ffffff] text-[#3a3a3a] hover:border-[#333333] cursor-pointer tabular-nums"
                      >
                        +{preset.toLocaleString('en-US')}
                      </button>
                    ))}
                  </div>
                </div>
                <button type="submit" disabled={adjustingCredit} className="ss-btn-outline w-full">
                  {adjustingCredit ? 'Sending SSC...' : 'Send / Update SSC Balance'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 4: SELLER SSC WITHDRAWALS / CASH-OUTS */}
        {activeTab === 'withdrawals' && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display-serif text-[28px] text-[#333232]">
                Seller SSC Cash-Out Requests ({allAdminCoinWithdrawals.length})
              </h2>
              <p className="text-[13px] text-[#636262]">
                Sellers withdraw earned SSC Coins (1 SSC = 1 MMK) via Wave Pay. Trigger automated
                Wave PayGate payout or mark Paid manually, or Reject to atomically refund SSC.
              </p>
            </div>

            {allAdminCoinWithdrawals.length === 0 ? (
              <p className="text-[14px] text-[#636262]">
                No seller SSC withdrawal requests submitted yet.
              </p>
            ) : (
              <div className="overflow-x-auto border border-[#e5e5e5]">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[#f5f5f5] border-b border-[#e5e5e5] text-[12px] uppercase tracking-[0.08em] text-[#636262]">
                    <tr>
                      <th className="py-3 px-4">Seller</th>
                      <th className="py-3 px-4">Amount (SSC / MMK)</th>
                      <th className="py-3 px-4">Payout Account</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Payout Control</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e5e5e5] text-[13px]">
                    {allAdminCoinWithdrawals.map((wd) => (
                      <tr key={wd.id}>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-[#3a3a3a]">{wd.studioName}</div>
                          <div className="text-[12px] text-[#636262]">{wd.userEmail}</div>
                          <div className="text-[11px] font-mono text-[#9f9f9f]">
                            {formatTimestamp(wd.createdAt)}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 tabular-nums">
                          <div className="font-bold text-[#3a3a3a]">{formatSSC(wd.amountSSC)}</div>
                          <div className="text-[12px] text-[#636262]">
                            {(Number(wd.amountSSC) || 0).toLocaleString('en-US')} MMK
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold">{wd.paymentMethod}</div>
                          <div className="text-[12px] font-mono text-[#3a3a3a]">
                            {wd.accountNumber}
                          </div>
                          <div className="text-[12px] text-[#636262]">{wd.accountName}</div>
                        </td>
                        <td className="py-3.5 px-4 uppercase text-[12px] font-bold">
                          {wd.status}
                          {wd.payoutReference && (
                            <div className="text-[11px] font-mono font-normal text-[#636262] normal-case mt-0.5">
                              Ref: {wd.payoutReference}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {wd.status === 'pending' ? (
                            <div className="flex flex-wrap items-center justify-end gap-2">
                              {wd.paymentMethod === 'WavePay' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    void requestConfirm({
                                      title: 'Disburse via Wave PayGate',
                                      message:
                                        'Send live MMK payout to this seller via PayGate Myanmar Wave Pay API and mark Paid?',
                                      details: [
                                        { label: 'Seller Studio', value: wd.studioName },
                                        {
                                          label: 'Wave Payout Amount',
                                          value: `${(Number(wd.amountSSC) || 0).toLocaleString('en-US')} MMK`,
                                        },
                                        { label: 'Wave Phone', value: wd.accountNumber },
                                        { label: 'Account Holder', value: wd.accountName },
                                      ],
                                      confirmLabel: 'Send Wave Payout',
                                    }).then((ok) => {
                                      if (ok) void disburseWithdrawalViaPayGate(wd);
                                    });
                                  }}
                                  className="inline-flex items-center gap-1 border border-[#333333] bg-[#333333] text-[#ffffff] px-2.5 py-1 text-[12px] cursor-pointer"
                                >
                                  <Check className="w-3 h-3" />
                                  Pay via PayGate
                                </button>
                              )}
                              <input
                                type="text"
                                value={payoutRefs[wd.id] || ''}
                                onChange={(e) =>
                                  setPayoutRefs((prev) => ({
                                    ...prev,
                                    [wd.id]: e.target.value,
                                  }))
                                }
                                placeholder="Payout TXN Ref"
                                className="w-[130px] border border-[#cccccc] px-2.5 py-1 text-[12px]"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const ref = payoutRefs[wd.id] || '';
                                  void requestConfirm({
                                    title: 'Confirm Seller Payout Paid',
                                    message:
                                      'Confirm that MMK has been transferred to the seller account and mark this withdrawal Paid?',
                                    details: [
                                      { label: 'Seller Studio', value: wd.studioName },
                                      {
                                        label: 'Payout Amount',
                                        value: `${(Number(wd.amountSSC) || 0).toLocaleString('en-US')} MMK (${formatSSC(wd.amountSSC)})`,
                                      },
                                      { label: 'Channel & Account', value: `${wd.paymentMethod} · ${wd.accountNumber}` },
                                      { label: 'Account Holder', value: wd.accountName },
                                      { label: 'Payout TXN Ref', value: ref.trim() || '(None entered)' },
                                    ],
                                    confirmLabel: 'Mark Paid',
                                  }).then((ok) => {
                                    if (ok) void reviewCoinWithdrawal(wd, 'paid', ref);
                                  });
                                }}
                                className="inline-flex items-center gap-1 border border-[#333333] bg-[#ffffff] text-[#3a3a3a] px-2.5 py-1 text-[12px] cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                                Mark Paid
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  void requestConfirm({
                                    title: 'Reject & Refund Withdrawal',
                                    message:
                                      'Reject this withdrawal request and refund the reserved SSC Coins back to the seller wallet?',
                                    details: [
                                      { label: 'Seller Studio', value: wd.studioName },
                                      { label: 'Refund Amount', value: formatSSC(wd.amountSSC) },
                                    ],
                                    tone: 'danger',
                                    confirmLabel: 'Reject & Refund',
                                  }).then((ok) => {
                                    if (ok) void reviewCoinWithdrawal(wd, 'rejected');
                                  });
                                }}
                                className="inline-flex items-center gap-1 border border-[#cccccc] px-2.5 py-1 text-[12px] text-[#636262] hover:text-[#3a3a3a] cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                                Reject &amp; Refund
                              </button>
                            </div>
                          ) : (
                            <span className="text-[12px] text-[#9f9f9f]">
                              Reviewed {wd.reviewedBy ? `by ${wd.reviewedBy}` : ''}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: SELLER SERVICE SETTINGS & SELLERS */}
        {activeTab === 'sellers' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <form
              onSubmit={(e) => void handleSaveSettings(e)}
              className="lg:col-span-5 bg-[#f5f5f5] border border-[#dddddd] p-7 space-y-5 h-fit"
            >
              <div>
                <p className="text-[11px] uppercase tracking-[0.1em] text-[#636262]">
                  {t.admin.sellerConfigKicker}
                </p>
                <h2 className="font-display-serif text-[28px] text-[#333232]">
                  {t.admin.sellerConfigTitle}
                </h2>
              </div>

              <div>
                <label className="block text-[12px] text-[#636262] mb-1">
                  {t.admin.sellerPriceLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  required
                  value={sellerPriceInput}
                  onChange={(e) => setSellerPriceInput(e.target.value)}
                  className="ss-input tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[12px] text-[#636262] mb-1">
                  {t.admin.commissionLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  max={90}
                  required
                  value={commissionInput}
                  onChange={(e) => setCommissionInput(e.target.value)}
                  className="ss-input tabular-nums"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] text-[#636262] mb-1">
                    Wave Pay Gateway Label
                  </label>
                  <input
                    type="text"
                    required
                    value={topUpNumberInput}
                    onChange={(e) => setTopUpNumberInput(e.target.value)}
                    className="ss-input font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#636262] mb-1">
                    Wave Pay Account Label
                  </label>
                  <input
                    type="text"
                    required
                    value={topUpAccountInput}
                    onChange={(e) => setTopUpAccountInput(e.target.value)}
                    className="ss-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] text-[#636262] mb-1">Store Tagline</label>
                <input
                  type="text"
                  value={taglineInput}
                  onChange={(e) => setTaglineInput(e.target.value)}
                  className="ss-input"
                />
              </div>

              <div>
                <label className="block text-[12px] text-[#636262] mb-1">
                  SSC Top-Up Instructions
                </label>
                <textarea
                  rows={3}
                  value={paymentInstrInput}
                  onChange={(e) => setPaymentInstrInput(e.target.value)}
                  className="ss-input"
                />
              </div>

              <label className="flex items-center gap-2.5 text-[13px] text-[#3a3a3a] cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoApproveInput}
                  onChange={(e) => setAutoApproveInput(e.target.checked)}
                  className="accent-[#333333]"
                />
                Instant activation after Seller Service SSC payment
              </label>

              <button type="submit" disabled={savingSettings} className="ss-btn-outline w-full">
                {savingSettings ? t.admin.saving : t.admin.saveSellerPricing}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-8">
              <div className="space-y-3">
                <h3 className="font-display-serif text-[26px] text-[#333232]">
                  Seller Service Purchases ({allAdminSellerOrders.length})
                </h3>
                {allAdminSellerOrders.length === 0 ? (
                  <p className="text-[14px] text-[#636262]">
                    No Seller Service purchases yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto border border-[#e5e5e5]">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-[#f5f5f5] border-b border-[#e5e5e5] text-[12px] uppercase tracking-[0.08em] text-[#636262]">
                        <tr>
                          <th className="py-3 px-4">Studio / User</th>
                          <th className="py-3 px-4">Fee</th>
                          <th className="py-3 px-4">Reference</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Control</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e5e5e5] text-[13px]">
                        {allAdminSellerOrders.map((ord) => (
                          <tr key={ord.id}>
                            <td className="py-3 px-4">
                              <div className="font-bold">{ord.studioName}</div>
                              <div className="text-[12px] text-[#636262]">{ord.userEmail}</div>
                            </td>
                            <td className="py-3 px-4 tabular-nums font-bold">
                              {formatSSC(ord.amountKs)}
                            </td>
                            <td className="py-3 px-4 font-mono text-[12px]">
                              {ord.paymentMethod} · {ord.paymentReference}
                            </td>
                            <td className="py-3 px-4 uppercase text-[12px]">{ord.status}</td>
                            <td className="py-3 px-4 text-right space-x-3">
                              {ord.status !== 'completed' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    void requestConfirm({
                                      title: 'Activate Seller Service',
                                      message: 'Grant active Seller publishing privileges to this studio?',
                                      details: [
                                        { label: 'Studio', value: ord.studioName },
                                        { label: 'User Email', value: ord.userEmail },
                                      ],
                                      confirmLabel: 'Activate Seller',
                                    }).then((ok) => {
                                      if (ok) void approveSellerOrder(ord, 'completed');
                                    });
                                  }}
                                  className="underline font-bold cursor-pointer"
                                >
                                  Activate
                                </button>
                              )}
                              {ord.status === 'completed' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    void requestConfirm({
                                      title: 'Revoke Seller Service',
                                      message: 'Suspend Seller privileges for this studio?',
                                      details: [
                                        { label: 'Studio', value: ord.studioName },
                                        { label: 'User Email', value: ord.userEmail },
                                      ],
                                      tone: 'danger',
                                      confirmLabel: 'Revoke Seller',
                                    }).then((ok) => {
                                      if (ok) void approveSellerOrder(ord, 'revoked');
                                    });
                                  }}
                                  className="underline text-[#636262] cursor-pointer"
                                >
                                  Revoke
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <h3 className="font-display-serif text-[26px] text-[#333232]">
                  Registered Sellers ({allAdminSellers.length})
                </h3>
                {allAdminSellers.length === 0 ? (
                  <p className="text-[14px] text-[#636262]">No active seller profiles yet.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {allAdminSellers.map((seller) => (
                      <div
                        key={seller.uid}
                        className="border border-[#e5e5e5] bg-[#ffffff] p-4 space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[14px]">{seller.studioName}</span>
                          <span className="text-[11px] uppercase tracking-[0.08em] text-[#636262]">
                            {seller.status}
                          </span>
                        </div>
                        <p className="text-[12px] text-[#636262]">{seller.displayName}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: OFFICIAL SELLING DOCUMENTS */}
        {activeTab === 'documents' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display-serif text-[28px] text-[#333232]">
                  Official Store Selling Documents ({allAdminStoreDocuments.length})
                </h2>
                <p className="text-[13px] text-[#636262]">
                  Manage commercial licenses, seller terms, submission checklists, and policies.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openDocEditor()}
                className="ss-btn-outline"
              >
                <Plus className="w-4 h-4" />
                <span>Add Selling Document</span>
              </button>
            </div>

            {docFormOpen && (
              <form
                onSubmit={(e) => void handleSaveStoreDoc(e)}
                className="bg-[#f5f5f5] border border-[#cccccc] p-6 space-y-4"
              >
                <h3 className="text-[15px] font-bold text-[#3a3a3a]">
                  {editingDocId ? 'Edit Store Document' : 'New Store Document'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <input
                    type="text"
                    required
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="Document Title"
                    className="ss-input"
                  />
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value as StoreDocType)}
                    className="ss-input"
                  >
                    {STORE_DOC_TYPES.map((dt) => (
                      <option key={dt.value} value={dt.value}>
                        {dt.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={docVersion}
                    onChange={(e) => setDocVersion(e.target.value)}
                    placeholder="Version (e.g. 1.0)"
                    className="ss-input"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={docSummary}
                  onChange={(e) => setDocSummary(e.target.value)}
                  placeholder="Summary"
                  className="ss-input"
                />
                <textarea
                  rows={6}
                  required
                  value={docMarkdown}
                  onChange={(e) => setDocMarkdown(e.target.value)}
                  placeholder="Full document content (Markdown)..."
                  className="ss-input font-mono text-[13px]"
                />
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={docPublished}
                      onChange={(e) => setDocPublished(e.target.checked)}
                      className="accent-[#333333]"
                    />
                    Published
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setDocFormOpen(false)}
                      className="text-[13px] underline cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="ss-btn-outline">
                      Save Document
                    </button>
                  </div>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {allAdminStoreDocuments.map((docItem) => (
                <div
                  key={docItem.id}
                  className="border border-[#e5e5e5] bg-[#ffffff] p-6 space-y-3"
                >
                  <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.08em] text-[#636262]">
                    <span>
                      {docItem.docType.replace('-', ' ')} · v{docItem.version}
                    </span>
                    <span>{docItem.published ? 'Published' : 'Draft'}</span>
                  </div>
                  <h3 className="text-[16px] font-bold text-[#3a3a3a]">{docItem.title}</h3>
                  <p className="text-[13px] text-[#636262]">{docItem.summary}</p>
                  <div className="pt-2 flex items-center gap-4 text-[12px]">
                    <button
                      type="button"
                      onClick={() => openDocEditor(docItem)}
                      className="underline cursor-pointer font-bold"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void requestConfirm({
                          title: 'Delete Selling Document',
                          message: 'Permanently delete this official selling document?',
                          details: [{ label: 'Document', value: docItem.title }],
                          tone: 'danger',
                          confirmLabel: 'Delete Document',
                        }).then((ok) => {
                          if (ok) void deleteStoreDocument(docItem.id);
                        });
                      }}
                      className="underline text-[#636262] cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: ORDERS & ADMINS */}
        {activeTab === 'orders' && (
          <div className="space-y-10">
            <div className="space-y-4">
              <h2 className="font-display-serif text-[28px] text-[#333232]">
                All Source Orders ({allAdminOrders.length})
              </h2>
              {allAdminOrders.length === 0 ? (
                <p className="text-[14px] text-[#636262]">No source orders recorded yet.</p>
              ) : (
                <div className="overflow-x-auto border border-[#e5e5e5]">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-[#f5f5f5] border-b border-[#e5e5e5] text-[12px] uppercase tracking-[0.08em] text-[#636262]">
                      <tr>
                        <th className="py-3 px-4">Order</th>
                        <th className="py-3 px-4">Source</th>
                        <th className="py-3 px-4">Buyer</th>
                        <th className="py-3 px-4">Total (SSC)</th>
                        <th className="py-3 px-4">Fee / Seller Net</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e5e5e5] text-[13px]">
                      {allAdminOrders.map((ord) => (
                        <tr key={ord.id}>
                          <td className="py-3 px-4 font-mono text-[12px]">{ord.id}</td>
                          <td className="py-3 px-4 font-bold">{ord.sourceTitle}</td>
                          <td className="py-3 px-4">
                            <div>{ord.buyerName}</div>
                            <div className="text-[12px] text-[#636262]">{ord.buyerEmail}</div>
                          </td>
                          <td className="py-3 px-4 tabular-nums font-bold">
                            {formatSSC(ord.amountKs)}
                          </td>
                          <td className="py-3 px-4 tabular-nums text-[12px]">
                            <div>Fee: {formatSSC(ord.commissionKs || 0)}</div>
                            <div className="text-[#636262]">
                              Net: {formatSSC(ord.sellerNetKs ?? ord.amountKs)}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <select
                              value={ord.status}
                              onChange={(e) => {
                                const nextStatus = e.target.value as typeof ord.status;
                                if (nextStatus === ord.status) return;
                                void requestConfirm({
                                  title: 'Update Order Status',
                                  message: `Change status for order ${ord.id} from "${ord.status}" to "${nextStatus}"?`,
                                  details: [
                                    { label: 'Source', value: ord.sourceTitle },
                                    { label: 'Buyer', value: ord.buyerName },
                                    { label: 'New Status', value: nextStatus.toUpperCase() },
                                  ],
                                  tone: nextStatus === 'refunded' ? 'danger' : 'default',
                                  confirmLabel: 'Update Status',
                                }).then((ok) => {
                                  if (ok) void updateOrderStatus(ord.id, nextStatus);
                                });
                              }}
                              className="border border-[#cccccc] px-2 py-1 text-[12px]"
                            >
                              <option value="completed">completed</option>
                              <option value="pending">pending</option>
                              <option value="refunded">refunded</option>
                            </select>
                          </td>
                          <td className="py-3 px-4 text-[#636262]">
                            {formatTimestamp(ord.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="bg-[#f5f5f5] border border-[#dddddd] p-6 space-y-4">
              <h3 className="font-display-serif text-[24px] text-[#333232]">
                Additional Admin Access Registry
              </h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const uid = newAdminUid.trim();
                  const email = newAdminEmail.trim();
                  void requestConfirm({
                    title: 'Grant Admin Access',
                    message:
                      'Grant full Administrator privileges to this user? Admins can manage listings, wallets, payouts, and store policies.',
                    details: [
                      { label: 'Google Email', value: email },
                      { label: 'Firebase UID', value: uid },
                    ],
                    confirmLabel: 'Grant Admin Role',
                  }).then((ok) => {
                    if (!ok) return;
                    void addAdminByUid(uid, email).then(() => {
                      setNewAdminUid('');
                      setNewAdminEmail('');
                    });
                  });
                }}
                className="grid grid-cols-1 md:grid-cols-3 gap-4"
              >
                <input
                  type="text"
                  required
                  value={newAdminUid}
                  onChange={(e) => setNewAdminUid(e.target.value)}
                  placeholder="Firebase User UID"
                  className="ss-input"
                />
                <input
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="Admin Google Email"
                  className="ss-input"
                />
                <button type="submit" className="ss-btn-outline">
                  Grant Admin Role
                </button>
              </form>

              {adminRecords.length > 0 && (
                <div className="space-y-2 pt-2">
                  {adminRecords.map((rec) => (
                    <div
                      key={rec.uid}
                      className="bg-[#ffffff] border border-[#e5e5e5] px-4 py-2.5 flex items-center justify-between text-[13px]"
                    >
                      <span>
                        <strong>{rec.email}</strong> ·{' '}
                        <span className="font-mono text-[12px]">{rec.uid}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          void requestConfirm({
                            title: 'Remove Admin Access',
                            message: 'Revoke Administrator privileges from this account?',
                            details: [
                              { label: 'Admin Email', value: rec.email },
                              { label: 'UID', value: rec.uid },
                            ],
                            tone: 'danger',
                            confirmLabel: 'Remove Admin',
                          }).then((ok) => {
                            if (ok) void removeAdminByUid(rec.uid);
                          });
                        }}
                        className="text-[12px] underline text-[#636262] cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
          </motion.div>
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {sourceModalOpen && (
          <SourceFormModal
            key={editingSource?.id || 'admin-new-source'}
            initialSource={editingSource}
            onClose={() => {
              setSourceModalOpen(false);
              setEditingSource(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
