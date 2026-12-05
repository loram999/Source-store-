import React, { useState } from 'react';
import { Banknote, Check, Coins, Edit3, Lock, Plus, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { computeEffectivePriceSSC, formatSSC, formatTimestamp } from '../lib/format';
import { getReadableErrorMessage } from '../lib/security';
import { GoogleGIcon } from './GoogleGIcon';
import { SourceFormModal } from './SourceFormModal';
import type { SourceProduct } from '../types';

export function SellerServiceView() {
  const {
    user,
    userProfile,
    coinBalanceSSC,
    setIsWalletOpen,
    isActiveSeller,
    settings,
    signInWithGoogle,
    purchaseSellerService,
    mySellerSources,
    mySellerSales,
    mySellerOrders,
    myCoinWithdrawals,
    requestCoinWithdrawal,
    updateSourceQuick,
    deleteSourcePackage,
    isFirestoreSeeded,
    requestConfirm,
    t,
  } = useStore();

  const [studioName, setStudioName] = useState(user?.displayName || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Seller SSC Withdrawal state (Wave Pay via PayGate)
  const [withdrawAccountNumber, setWithdrawAccountNumber] = useState('');
  const [withdrawAccountName, setWithdrawAccountName] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawError, setWithdrawError] = useState('');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<SourceProduct | null>(null);

  const feeSSC = settings.sellerServicePriceKs;
  const hasEnoughBalance = coinBalanceSSC >= feeSSC;

  const handlePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (!hasEnoughBalance) {
      setError(t.bag.insufficientBalance);
      return;
    }

    const confirmed = await requestConfirm({
      title: t.seller.sellerPass,
      message:
        'Confirm activating your Seller Service membership? Your SSC Coin balance will be debited immediately.',
      details: [
        { label: t.seller.studioNameLabel, value: studioName.trim() || user.displayName || 'Creator' },
        { label: 'Membership Fee', value: formatSSC(feeSSC) },
        { label: t.bag.yourBalance, value: formatSSC(coinBalanceSSC) },
        { label: 'Balance After', value: formatSSC(Math.max(0, coinBalanceSSC - feeSSC)) },
      ],
      confirmLabel: `${t.seller.purchaseButton} (${formatSSC(feeSSC)})`,
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      await purchaseSellerService(studioName);
    } catch (err) {
      setError(getReadableErrorMessage(err, 'Unable to activate Seller Service.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawError('');
    const cleanAmount = Math.round(Number(withdrawAmount) || 0);
    const confirmed = await requestConfirm({
      title: t.seller.withdrawTitle,
      message:
        'Confirm withdrawing this SSC Coin balance to your Wave Pay account? PayGate will process the MMK transfer immediately.',
      details: [
        {
          label: 'Withdrawal Amount',
          value: `${cleanAmount.toLocaleString('en-US')} SSC (${cleanAmount.toLocaleString('en-US')} MMK)`,
        },
        { label: t.seller.withdrawChannel, value: 'Wave Pay' },
        { label: t.seller.withdrawAccountNumber, value: withdrawAccountNumber.trim() },
        { label: t.seller.withdrawAccountName, value: withdrawAccountName.trim() },
      ],
      confirmLabel: t.seller.withdrawSubmit,
    });
    if (!confirmed) return;

    setWithdrawing(true);
    try {
      await requestCoinWithdrawal(cleanAmount, withdrawAccountNumber, withdrawAccountName);
      setWithdrawAmount('');
    } catch (err) {
      setWithdrawError(getReadableErrorMessage(err, 'Unable to process Wave Pay withdrawal.'));
    } finally {
      setWithdrawing(false);
    }
  };

  const handleToggleVisibility = async (src: SourceProduct) => {
    const nextPublished = !src.published;
    const confirmed = await requestConfirm({
      title: nextPublished ? 'Publish Source Listing' : 'Move Listing to Draft',
      message: nextPublished
        ? 'Make this source package visible to buyers in the public catalog?'
        : 'Hide this source package from the public catalog and move it to Draft?',
      details: [
        { label: 'Source', value: src.title },
        { label: 'New Visibility', value: nextPublished ? 'Published (Public)' : 'Draft (Hidden)' },
      ],
    });
    if (!confirmed) return;
    await updateSourceQuick(src.id, { published: nextPublished });
  };

  const handleDeleteSource = async (src: SourceProduct) => {
    const confirmed = await requestConfirm({
      title: 'Delete Source Package',
      message:
        'Permanently delete this unverified source package, its protected payload, and attached selling documents? This cannot be undone.',
      details: [
        { label: 'Source Title', value: src.title },
        { label: 'Category', value: src.category },
      ],
      tone: 'danger',
      confirmLabel: 'Delete Source',
    });
    if (!confirmed) return;
    await deleteSourcePackage(src);
  };

  const completedSales = mySellerSales.filter((o) => o.status === 'completed');
  const totalGrossSSC = completedSales.reduce((sum, o) => sum + o.amountKs, 0);
  const netEarningsSSC = completedSales.reduce(
    (sum, o) =>
      sum +
      (typeof o.sellerNetKs === 'number'
        ? o.sellerNetKs
        : Math.round(o.amountKs * (1 - (settings.commissionPercent || 1) / 100))),
    0
  );

  return (
    <div className="bg-[#ffffff] min-h-[75vh]">
      <section className="bg-[#333333] text-[#ffffff] py-14">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3">
            <p className="text-[12px] tracking-[0.12em] uppercase text-[#afafaf]">
              {t.seller.kicker}
            </p>
            <h1 className="font-display-serif text-[40px] leading-[1.1] tracking-[0.06em]">
              {isActiveSeller ? t.seller.studioTitle : t.seller.serviceTitle}
            </h1>
            <p className="text-[15px] text-[#dddddd] max-w-[640px]">
              {isActiveSeller ? t.seller.studioSubtitle : t.seller.serviceSubtitle}
            </p>
          </div>
          {isActiveSeller && (
            <button
              type="button"
              onClick={() => {
                setEditingSource(null);
                setFormModalOpen(true);
              }}
              className="ss-btn-outline-dark shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{t.seller.uploadNewSource}</span>
            </button>
          )}
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-6 py-12">
        {isActiveSeller ? (
          <div className="space-y-12">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { label: t.seller.publishedListings, value: String(mySellerSources.length) },
                { label: t.seller.completedSales, value: String(completedSales.length) },
                { label: t.seller.grossRevenue, value: formatSSC(totalGrossSSC) },
                {
                  label: `${t.seller.netPayout} (${100 - settings.commissionPercent}%)`,
                  value: formatSSC(netEarningsSSC),
                },
              ].map((stat, idx) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                  className="bg-[#f5f5f5] border border-[#e5e5e5] p-6"
                >
                  <p className="text-[12px] uppercase tracking-[0.08em] text-[#636262]">
                    {stat.label}
                  </p>
                  <p className="font-display-serif text-[34px] text-[#333232] mt-2 tabular-nums">
                    {stat.value}
                  </p>
                </motion.div>
              ))}
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e5e5e5] pb-3">
                <div>
                  <h2 className="font-display-serif text-[28px] text-[#333232]">
                    {t.seller.yourListings}
                  </h2>
                  <p className="text-[12px] text-[#636262]">{t.seller.verifiedLockNote}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingSource(null);
                    setFormModalOpen(true);
                  }}
                  className="ss-btn-outline"
                >
                  <Upload className="w-4 h-4" />
                  <span>{t.seller.uploadSource}</span>
                </button>
              </div>

              {mySellerSources.length === 0 ? (
                <div className="bg-[#f5f5f5] border border-[#e5e5e5] p-12 text-center space-y-4">
                  <p className="text-[15px] text-[#636262]">{t.seller.noListings}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSource(null);
                      setFormModalOpen(true);
                    }}
                    className="ss-btn-outline"
                  >
                    {t.seller.uploadFirst}
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto border border-[#e5e5e5]">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-[#f5f5f5] border-b border-[#e5e5e5] text-[12px] uppercase tracking-[0.08em] text-[#636262]">
                      <tr>
                        <th className="py-3.5 px-4">Title</th>
                        <th className="py-3.5 px-4">Verification</th>
                        <th className="py-3.5 px-4">Price / Discount</th>
                        <th className="py-3.5 px-4">Sales</th>
                        <th className="py-3.5 px-4">Visibility</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e5e5e5] text-[14px]">
                      {mySellerSources.map((src) => {
                        const isVerified = src.verificationStatus === 'verified';
                        const effPrice = computeEffectivePriceSSC(src.priceKs, src.discountPercent);
                        return (
                          <tr key={src.id} className="hover:bg-[#f5f5f5]/50">
                            <td className="py-4 px-4 font-bold text-[#3a3a3a]">
                              <div>{src.title}</div>
                              <div className="text-[12px] font-normal text-[#636262]">
                                {src.category} · v{src.version} · {src.sourceFileName}
                              </div>
                            </td>
                            <td className="py-4 px-4 text-[12px]">
                              {isVerified ? (
                                <span className="inline-flex items-center gap-1 font-bold text-[#3a3a3a]">
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                  {t.catalog.verifiedLabel}
                                </span>
                              ) : (
                                <span className="text-[#636262]">{t.catalog.unverifiedLabel}</span>
                              )}
                            </td>
                            <td className="py-4 px-4 tabular-nums">
                              <div className="font-bold text-[#3a3a3a]">{formatSSC(effPrice)}</div>
                              {src.discountPercent > 0 && (
                                <div className="text-[11px] text-[#636262]">
                                  Base {formatSSC(src.priceKs)} (-{src.discountPercent}%)
                                </div>
                              )}
                            </td>
                            <td className="py-4 px-4 tabular-nums">{src.salesCount}</td>
                            <td className="py-4 px-4">
                              <button
                                type="button"
                                onClick={() => void handleToggleVisibility(src)}
                                className="text-[12px] underline text-[#3a3a3a] cursor-pointer"
                              >
                                {src.published ? 'Published' : 'Draft'}
                              </button>
                            </td>
                            <td className="py-4 px-4 text-right space-x-3 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingSource(src);
                                  setFormModalOpen(true);
                                }}
                                className="inline-flex items-center gap-1 text-[12px] text-[#3a3a3a] underline cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                {isVerified ? 'Discount / Docs' : 'Edit'}
                              </button>
                              {isVerified ? (
                                <span
                                  className="inline-flex items-center gap-1 text-[12px] text-[#9f9f9f]"
                                  title={t.seller.verifiedLockNote}
                                >
                                  <Lock className="w-3 h-3" />
                                  Locked
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteSource(src)}
                                  className="inline-flex items-center gap-1 text-[12px] text-[#636262] hover:text-[#3a3a3a] cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Delete
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <h2 className="font-display-serif text-[28px] text-[#333232] border-b border-[#e5e5e5] pb-3">
                {t.seller.recentSales}
              </h2>
              {mySellerSales.length === 0 ? (
                <p className="text-[14px] text-[#636262]">{t.seller.noSales}</p>
              ) : (
                <div className="overflow-x-auto border border-[#e5e5e5]">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-[#f5f5f5] border-b border-[#e5e5e5] text-[12px] uppercase tracking-[0.08em] text-[#636262]">
                      <tr>
                        <th className="py-3 px-4">Order</th>
                        <th className="py-3 px-4">Source</th>
                        <th className="py-3 px-4">Buyer</th>
                        <th className="py-3 px-4">Gross</th>
                        <th className="py-3 px-4">Net Credited</th>
                        <th className="py-3 px-4">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e5e5e5] text-[14px]">
                      {mySellerSales.map((ord) => (
                        <tr key={ord.id}>
                          <td className="py-3 px-4 font-mono text-[12px]">{ord.id}</td>
                          <td className="py-3 px-4 font-bold">{ord.sourceTitle}</td>
                          <td className="py-3 px-4 text-[#636262]">{ord.buyerName}</td>
                          <td className="py-3 px-4 tabular-nums">{formatSSC(ord.amountKs)}</td>
                          <td className="py-3 px-4 tabular-nums font-bold">
                            {formatSSC(ord.sellerNetKs ?? ord.amountKs)}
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

            {/* SSC Cash-Out / Withdrawal to MMK */}
            <div className="border border-[#dddddd] bg-[#f5f5f5] p-6 lg:p-8 space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#dddddd] pb-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.1em] text-[#636262]">
                    {t.seller.withdrawKicker}
                  </p>
                  <h2 className="font-display-serif text-[28px] text-[#333232]">
                    {t.seller.withdrawTitle}
                  </h2>
                  <p className="text-[13px] text-[#636262] mt-1 max-w-[680px]">
                    {t.seller.withdrawSubtitle}
                  </p>
                </div>
                <div className="bg-[#333333] text-[#ffffff] px-5 py-3 text-right">
                  <p className="text-[11px] uppercase tracking-[0.08em] text-[#afafaf]">
                    {t.seller.withdrawableBalance}
                  </p>
                  <p className="font-display-serif text-[26px] leading-tight tabular-nums">
                    {formatSSC(coinBalanceSSC)}
                  </p>
                  <p className="text-[11px] text-[#dddddd] tabular-nums">
                    = {coinBalanceSSC.toLocaleString('en-US')} MMK
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <form
                  onSubmit={(e) => void handleWithdrawal(e)}
                  className="lg:col-span-5 bg-[#ffffff] border border-[#dddddd] p-6 space-y-4 h-fit"
                >
                  {withdrawError && (
                    <div className="border border-[#3a3a3a] bg-[#f5f5f5] p-3 text-[12px] text-[#3a3a3a]">
                      {withdrawError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[12px] text-[#636262] mb-1">
                        {t.seller.withdrawChannel}
                      </label>
                      <div className="ss-input bg-[#f5f5f5] font-bold text-[#333232] flex items-center justify-between">
                        <span>Wave Pay</span>
                        <span className="text-[10px] uppercase tracking-[0.08em] text-[#636262]">
                          PayGate
                        </span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[12px] text-[#636262] mb-1">
                        {t.seller.withdrawAmountLabel}
                      </label>
                      <input
                        type="number"
                        min={1000}
                        max={Math.max(1000, coinBalanceSSC)}
                        step={500}
                        required
                        value={withdrawAmount}
                        onChange={(e) => setWithdrawAmount(e.target.value)}
                        placeholder="10000"
                        className="ss-input tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {[5000, 10000, 25000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        disabled={coinBalanceSSC < preset}
                        onClick={() => setWithdrawAmount(String(preset))}
                        className="px-2.5 py-1 text-[12px] border border-[#cccccc] bg-[#f5f5f5] text-[#3a3a3a] hover:border-[#333333] disabled:opacity-40 cursor-pointer tabular-nums"
                      >
                        {preset.toLocaleString('en-US')} SSC
                      </button>
                    ))}
                    {coinBalanceSSC >= 1000 && (
                      <button
                        type="button"
                        onClick={() => setWithdrawAmount(String(coinBalanceSSC))}
                        className="px-2.5 py-1 text-[12px] border border-[#333333] bg-[#ffffff] text-[#3a3a3a] cursor-pointer tabular-nums font-bold"
                      >
                        Max ({coinBalanceSSC.toLocaleString('en-US')})
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[12px] text-[#636262] mb-1">
                        {t.seller.withdrawAccountNumber}
                      </label>
                      <input
                        type="text"
                        required
                        value={withdrawAccountNumber}
                        onChange={(e) => setWithdrawAccountNumber(e.target.value)}
                        placeholder="09xxxxxxxxx"
                        className="ss-input font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] text-[#636262] mb-1">
                        {t.seller.withdrawAccountName}
                      </label>
                      <input
                        type="text"
                        required
                        value={withdrawAccountName}
                        onChange={(e) => setWithdrawAccountName(e.target.value)}
                        placeholder="Account Holder Name"
                        className="ss-input"
                      />
                    </div>
                  </div>

                  <p className="text-[11px] text-[#636262]">{t.seller.withdrawMinNote}</p>

                  <button
                    type="submit"
                    disabled={withdrawing || coinBalanceSSC < 1000}
                    className="ss-btn-outline w-full"
                  >
                    <Banknote className="w-4 h-4" />
                    <span>
                      {withdrawing ? t.seller.withdrawSubmitting : t.seller.withdrawSubmit}
                    </span>
                  </button>
                </form>

                <div className="lg:col-span-7 bg-[#ffffff] border border-[#dddddd] p-6 space-y-4">
                  <h3 className="text-[14px] font-bold uppercase tracking-[0.06em] text-[#3a3a3a] border-b border-[#e5e5e5] pb-2">
                    {t.seller.withdrawHistoryTitle} ({myCoinWithdrawals.length})
                  </h3>

                  {myCoinWithdrawals.length === 0 ? (
                    <p className="text-[13px] text-[#636262] py-4">
                      {t.seller.withdrawNoHistory}
                    </p>
                  ) : (
                    <div className="divide-y divide-[#e5e5e5]">
                      {myCoinWithdrawals.map((wd) => (
                        <div
                          key={wd.id}
                          className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-[13px]"
                        >
                          <div>
                            <div className="font-bold text-[#3a3a3a] tabular-nums">
                              {(Number(wd.amountSSC) || 0).toLocaleString('en-US')} SSC (
                              {(Number(wd.amountSSC) || 0).toLocaleString('en-US')} MMK)
                            </div>
                            <div className="text-[12px] text-[#636262]">
                              {wd.paymentMethod} · {wd.accountNumber} ({wd.accountName})
                            </div>
                            <div className="text-[11px] text-[#9f9f9f]">
                              {formatTimestamp(wd.createdAt)}
                              {wd.payoutReference ? ` · Ref: ${wd.payoutReference}` : ''}
                            </div>
                          </div>
                          <span
                            className={`text-[11px] uppercase tracking-[0.08em] font-bold ${
                              wd.status === 'paid'
                                ? 'text-[#3a3a3a]'
                                : wd.status === 'rejected'
                                  ? 'text-[#9f9f9f]'
                                  : 'text-[#636262]'
                            }`}
                          >
                            {wd.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7 space-y-8">
              <div className="space-y-3">
                <p className="text-[12px] uppercase tracking-[0.1em] text-[#636262]">
                  {t.seller.membershipKicker}
                </p>
                <h2 className="font-display-serif text-[32px] text-[#333232]">
                  {t.seller.membershipTitle}
                </h2>
                <p className="text-[15px] text-[#3a3a3a] leading-[1.6]">
                  {t.seller.membershipDesc} ({100 - settings.commissionPercent}% payout)
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { title: t.seller.featHostingTitle, desc: t.seller.featHostingDesc },
                  { title: t.seller.featPricingTitle, desc: t.seller.featPricingDesc },
                  { title: t.seller.featPreviewTitle, desc: t.seller.featPreviewDesc },
                  { title: t.seller.featDocsTitle, desc: t.seller.featDocsDesc },
                ].map((feat) => (
                  <div
                    key={feat.title}
                    className="bg-[#f5f5f5] border border-[#e5e5e5] p-5 space-y-1.5"
                  >
                    <div className="flex items-center gap-2 text-[14px] font-bold text-[#3a3a3a]">
                      <Check className="w-4 h-4 text-[#3a3a3a]" />
                      <span>{feat.title}</span>
                    </div>
                    <p className="text-[13px] text-[#636262]">{feat.desc}</p>
                  </div>
                ))}
              </div>

              {mySellerOrders.length > 0 && (
                <div className="border border-[#dddddd] bg-[#f5f5f5] p-6 space-y-2">
                  <p className="text-[12px] uppercase tracking-[0.08em] text-[#636262]">
                    Recent Seller Service Request
                  </p>
                  {mySellerOrders.map((o) => (
                    <div key={o.id} className="flex items-center justify-between text-[14px]">
                      <span>
                        {o.studioName} · Ref: {o.paymentReference}
                      </span>
                      <span className="font-bold uppercase text-[12px]">{o.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5">
              <div className="bg-[#f5f5f5] border border-[#dddddd] p-8 space-y-6">
                <div className="flex items-baseline justify-between border-b border-[#dddddd] pb-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.1em] text-[#636262]">
                      {t.seller.oneTimeActivation}
                    </p>
                    <h3 className="font-display-serif text-[26px] text-[#333232]">
                      {t.seller.sellerPass}
                    </h3>
                  </div>
                  <span className="text-[24px] font-bold text-[#333232] tabular-nums">
                    {formatSSC(feeSSC)}
                  </span>
                </div>

                {userProfile?.sellerStatus === 'pending' ? (
                  <div className="bg-[#ffffff] border border-[#cccccc] p-5 space-y-2">
                    <p className="text-[14px] font-bold text-[#3a3a3a]">
                      {t.seller.pendingTitle}
                    </p>
                    <p className="text-[13px] text-[#636262]">{t.seller.pendingDesc}</p>
                  </div>
                ) : (
                  <form onSubmit={(e) => void handlePurchase(e)} className="space-y-4">
                    {user && (
                      <div className="bg-[#ffffff] border border-[#dddddd] p-4 flex items-center justify-between text-[13px]">
                        <span className="inline-flex items-center gap-1.5 text-[#636262]">
                          <Coins className="w-4 h-4 text-[#3a3a3a]" />
                          {t.bag.yourBalance}
                        </span>
                        <span className="font-bold text-[#3a3a3a] tabular-nums">
                          {formatSSC(coinBalanceSSC)}
                        </span>
                      </div>
                    )}

                    {!isFirestoreSeeded && (
                      <div className="bg-[#ffffff] border border-[#cccccc] p-3 text-[12px] text-[#636262]">
                        Note: Store settings must be initialized once by an Admin before checkout
                        completes.
                      </div>
                    )}

                    {error && (
                      <div className="border border-[#3a3a3a] bg-[#ffffff] p-3 text-[12px] text-[#3a3a3a]">
                        {error}
                      </div>
                    )}

                    <div>
                      <label className="block text-[12px] text-[#636262] mb-1">
                        {t.seller.studioNameLabel}
                      </label>
                      <input
                        type="text"
                        required
                        value={studioName}
                        onChange={(e) => setStudioName(e.target.value)}
                        placeholder={t.seller.studioNamePlaceholder}
                        className="ss-input"
                      />
                    </div>

                    {user ? (
                      hasEnoughBalance ? (
                        <button
                          type="submit"
                          disabled={submitting}
                          className="ss-btn-outline w-full"
                        >
                          {submitting
                            ? t.seller.activating
                            : `${t.seller.purchaseButton} (${formatSSC(feeSSC)})`}
                        </button>
                      ) : (
                        <div className="space-y-2">
                          <div className="bg-[#ffffff] border border-[#cccccc] p-3 text-[12px] text-[#3a3a3a]">
                            {t.bag.insufficientBalance}
                          </div>
                          <button
                            type="button"
                            onClick={() => setIsWalletOpen(true)}
                            className="ss-btn-outline w-full"
                          >
                            {t.seller.topUpFirst}
                          </button>
                        </div>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => void signInWithGoogle()}
                        className="ss-btn-outline w-full"
                      >
                        <GoogleGIcon />
                        <span>{t.seller.signInToContinue}</span>
                      </button>
                    )}
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      <AnimatePresence>
        {formModalOpen && (
          <SourceFormModal
            key={editingSource?.id || 'seller-new-source'}
            initialSource={editingSource}
            onClose={() => {
              setFormModalOpen(false);
              setEditingSource(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
