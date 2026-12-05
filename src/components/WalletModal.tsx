import React, { useState } from 'react';
import { ArrowRight, Check, Coins, Copy, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { formatSSC, formatTimestamp } from '../lib/format';
import type { WaveDepositSession } from '../lib/paygate';
import { getReadableErrorMessage } from '../lib/security';
import { GoogleGIcon } from './GoogleGIcon';

export function WalletModal() {
  const {
    user,
    coinBalanceSSC,
    myCoinTopUps,
    isWalletOpen,
    setIsWalletOpen,
    initiateWaveDeposit,
    verifyWaveDeposit,
    signInWithGoogle,
    requestConfirm,
    t,
  } = useStore();

  const [amountSSC, setAmountSSC] = useState('35000');
  const [depositSession, setDepositSession] = useState<WaveDepositSession | null>(null);
  const [trxCode, setTrxCode] = useState('');
  const [initiating, setInitiating] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const [successNote, setSuccessNote] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCopyNumber = (phone: string) => {
    void navigator.clipboard?.writeText(phone).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  const handleInitiateDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessNote('');

    if (!user) {
      await signInWithGoogle();
      return;
    }

    const cleanAmount = Math.round(Number(amountSSC) || 0);
    if (cleanAmount < 1000) {
      setError('Minimum Wave Pay deposit is 1,000 SSC (1,000 MMK).');
      return;
    }

    setInitiating(true);
    try {
      const session = await initiateWaveDeposit(cleanAmount);
      setDepositSession(session);
      setTrxCode('');
    } catch (err) {
      setError(getReadableErrorMessage(err, 'Unable to request Wave Pay deposit account.'));
    } finally {
      setInitiating(false);
    }
  };

  const handleVerifyDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositSession) return;
    setError('');
    setSuccessNote('');

    if (!user) {
      await signInWithGoogle();
      return;
    }

    const cleanCode = trxCode.trim();
    if (cleanCode.length < 4) {
      setError('Please enter the Wave Pay last 5 digits or full Trx ID.');
      return;
    }

    const sessionAmount = Number(depositSession.amount) || Math.round(Number(amountSSC) || 0);
    const confirmed = await requestConfirm({
      title: t.wallet.submitTopUp,
      message:
        'Confirm that you transferred the exact MMK amount via Wave Pay and want to verify this transaction now?',
      details: [
        {
          label: 'Amount',
          value: `${sessionAmount.toLocaleString('en-US')} SSC (${sessionAmount.toLocaleString('en-US')} MMK)`,
        },
        { label: t.wallet.methodLabel, value: 'Wave Pay' },
        {
          label: 'Wave Receiver',
          value: `${depositSession.phone_number} (${depositSession.account_name})`,
        },
        { label: 'Last 5 Digits / Trx ID', value: cleanCode },
      ],
      confirmLabel: t.wallet.verifyAndCredit,
    });
    if (!confirmed) return;

    setVerifying(true);
    try {
      const res = await verifyWaveDeposit(
        depositSession.auth_token,
        sessionAmount,
        cleanCode
      );
      const creditedAmount = Number(res.amountSSC) || sessionAmount;
      setDepositSession(null);
      setTrxCode('');
      setSuccessNote(
        res.creditedImmediately
          ? `Wave Pay verified (Trx: ${res.trxId}). ${creditedAmount.toLocaleString('en-US')} SSC added to your balance.`
          : `Wave Pay verified via PayGate (Trx: ${res.trxId}) for ${creditedAmount.toLocaleString('en-US')} SSC and queued for Admin balance release.`
      );
    } catch (err) {
      setError(getReadableErrorMessage(err, 'Unable to verify Wave Pay transaction.'));
    } finally {
      setVerifying(false);
    }
  };

  return (
    <AnimatePresence>
      {isWalletOpen && (
        <motion.div
          key="wallet-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          onClick={() => setIsWalletOpen(false)}
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto"
        >
          <motion.div
            key="wallet-modal-panel"
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#ffffff] border border-[#cccccc] w-full max-w-[720px] max-h-[92vh] overflow-y-auto shadow-2xl"
          >
            <div className="sticky top-0 bg-[#ffffff] border-b border-[#dddddd] px-7 py-5 flex items-center justify-between z-10">
              <div>
                <p className="text-[11px] uppercase tracking-[0.1em] text-[#636262]">
                  {t.wallet.kicker}
                </p>
                <h2 className="font-display-serif text-[28px] leading-tight text-[#333232]">
                  {t.wallet.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsWalletOpen(false)}
                className="p-2 text-[#636262] hover:text-[#3a3a3a] cursor-pointer"
                aria-label="Close SSC Wallet"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-7 space-y-7">
              {/* Balance Hero Block */}
              <div className="bg-[#333333] text-[#ffffff] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#afafaf]">
                    {t.wallet.balanceLabel}
                  </p>
                  <p className="font-display-serif text-[38px] leading-none tabular-nums flex items-center gap-3">
                    <Coins className="w-7 h-7 text-[#dddddd] stroke-[1.5]" />
                    <span>{user ? formatSSC(coinBalanceSSC) : '0 SSC'}</span>
                  </p>
                </div>
                <p className="text-[12px] text-[#dddddd] max-w-[260px] leading-relaxed">
                  {t.wallet.rateNote}
                </p>
              </div>

              {/* Automated Wave Pay SSC Purchase Flow (Wave Pay Only) */}
              <div className="bg-[#f5f5f5] border border-[#dddddd] p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[14px] font-bold uppercase tracking-[0.06em] text-[#3a3a3a]">
                      {t.wallet.topUpTitle}
                    </h3>
                    <p className="text-[13px] text-[#636262] mt-1">{t.wallet.transferTo}</p>
                  </div>
                  <span className="border border-[#333333] bg-[#ffffff] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[#333232]">
                    Wave Pay
                  </span>
                </div>

                {error && (
                  <div className="border border-[#3a3a3a] bg-[#ffffff] p-3 text-[12px] text-[#3a3a3a]">
                    {error}
                  </div>
                )}

                {successNote && (
                  <div className="border border-[#333333] bg-[#ffffff] p-3.5 text-[12px] text-[#333232] flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{successNote}</span>
                  </div>
                )}

                {!depositSession ? (
                  <form onSubmit={(e) => void handleInitiateDeposit(e)} className="space-y-4">
                    <div>
                      <label className="block text-[12px] text-[#636262] mb-1">
                        {t.wallet.amountLabel}
                      </label>
                      <input
                        type="number"
                        min={1000}
                        step={500}
                        required
                        value={amountSSC}
                        onChange={(e) => setAmountSSC(e.target.value)}
                        className="ss-input tabular-nums"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {[5000, 15000, 35000, 100000].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setAmountSSC(String(preset))}
                          className={`px-2.5 py-1 text-[12px] border cursor-pointer tabular-nums ${
                            Number(amountSSC) === preset
                              ? 'border-[#333333] bg-[#333333] text-[#ffffff] font-bold'
                              : 'border-[#cccccc] bg-[#ffffff] text-[#3a3a3a] hover:border-[#333333]'
                          }`}
                        >
                          {preset.toLocaleString('en-US')} SSC
                        </button>
                      ))}
                    </div>

                    {user ? (
                      <button
                        type="submit"
                        disabled={initiating}
                        className="ss-btn-outline w-full"
                      >
                        <span>
                          {initiating
                            ? t.wallet.gettingDepositAccount
                            : t.wallet.getDepositAccount}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void signInWithGoogle()}
                        className="ss-btn-outline w-full"
                      >
                        <GoogleGIcon />
                        <span>{t.nav.signIn}</span>
                      </button>
                    )}
                  </form>
                ) : (
                  <form onSubmit={(e) => void handleVerifyDeposit(e)} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-[#ffffff] border border-[#333333] p-4">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.08em] text-[#636262]">
                          {t.wallet.methodLabel}
                        </p>
                        <p className="text-[14px] font-bold text-[#3a3a3a] mt-0.5">Wave Pay</p>
                      </div>
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.08em] text-[#636262]">
                          {t.wallet.accountNumber}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[15px] font-bold font-mono text-[#333232] tabular-nums">
                            {depositSession.phone_number}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyNumber(depositSession.phone_number)}
                            className="text-[#636262] hover:text-[#3a3a3a] cursor-pointer"
                            aria-label="Copy Wave Pay phone number"
                            title="Copy number"
                          >
                            {copied ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.08em] text-[#636262]">
                          {t.wallet.accountName}
                        </p>
                        <p className="text-[14px] font-bold text-[#3a3a3a] mt-0.5">
                          {depositSession.account_name}
                        </p>
                      </div>
                    </div>

                    <div className="bg-[#ffffff] border border-[#dddddd] px-4 py-3 flex items-center justify-between text-[13px]">
                      <span className="text-[#636262]">Exact Transfer Amount</span>
                      <span className="font-bold text-[#333232] tabular-nums">
                        {(Number(depositSession.amount) || Number(amountSSC) || 0).toLocaleString('en-US')} MMK (=
                        {(Number(depositSession.amount) || Number(amountSSC) || 0).toLocaleString('en-US')} SSC)
                      </span>
                    </div>

                    <div>
                      <label className="block text-[12px] text-[#636262] mb-1">
                        {t.wallet.trxCodeLabel}
                      </label>
                      <input
                        type="text"
                        required
                        value={trxCode}
                        onChange={(e) => setTrxCode(e.target.value)}
                        placeholder={t.wallet.trxCodePlaceholder}
                        className="ss-input font-mono"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setDepositSession(null);
                          setTrxCode('');
                          setError('');
                        }}
                        className="ss-btn-outline w-full"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>{t.wallet.changeAmount}</span>
                      </button>
                      <button
                        type="submit"
                        disabled={verifying}
                        className="ss-btn-primary sm:col-span-2 w-full"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>
                          {verifying ? t.wallet.verifyingPayment : t.wallet.verifyAndCredit}
                        </span>
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* User Top-Up Request History */}
              {user && (
                <div className="space-y-3">
                  <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#3a3a3a] border-b border-[#e5e5e5] pb-2">
                    {t.wallet.historyTitle}
                  </h3>
                  {myCoinTopUps.length === 0 ? (
                    <p className="text-[13px] text-[#636262]">{t.wallet.noHistory}</p>
                  ) : (
                    <div className="divide-y divide-[#e5e5e5] border border-[#e5e5e5]">
                      {myCoinTopUps.map((item) => (
                        <div
                          key={item.id}
                          className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[13px]"
                        >
                          <div>
                            <span className="font-bold text-[#3a3a3a] tabular-nums">
                              {(Number(item.amountSSC) || 0).toLocaleString('en-US')} SSC
                            </span>
                            <span className="text-[#636262] ml-2">
                              · {item.paymentMethod || 'WavePay'} · Trx: {item.paymentReference}
                            </span>
                            <div className="text-[11px] text-[#9f9f9f]">
                              {formatTimestamp(item.createdAt)} · {item.senderPhone}
                            </div>
                          </div>
                          <span
                            className={`text-[11px] uppercase tracking-[0.08em] font-bold ${
                              item.status === 'approved'
                                ? 'text-[#3a3a3a]'
                                : item.status === 'rejected'
                                  ? 'text-[#9f9f9f] line-through'
                                  : 'text-[#636262]'
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
