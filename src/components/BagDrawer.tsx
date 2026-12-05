import React, { useState } from 'react';
import { Coins, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { computeEffectivePriceSSC, formatSSC } from '../lib/format';
import { getReadableErrorMessage } from '../lib/security';
import { GoogleGIcon } from './GoogleGIcon';

interface BagDrawerProps {
  onSuccess: () => void;
}

export function BagDrawer({ onSuccess }: BagDrawerProps) {
  const {
    isBagOpen,
    setIsBagOpen,
    setIsWalletOpen,
    bagIds,
    sources,
    removeFromBag,
    clearBag,
    user,
    coinBalanceSSC,
    signInWithGoogle,
    purchaseSources,
    requestConfirm,
    t,
  } = useStore();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const bagItems = sources.filter((s) => bagIds.includes(s.id));
  const totalSSC = bagItems.reduce(
    (sum, item) => sum + computeEffectivePriceSSC(item.priceKs, item.discountPercent),
    0
  );
  const hasEnoughBalance = coinBalanceSSC >= totalSSC;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (bagItems.length === 0) return;
    if (!hasEnoughBalance) {
      setError(t.bag.insufficientBalance);
      return;
    }

    const confirmed = await requestConfirm({
      title: t.bag.checkout,
      message:
        'Confirm purchasing these source packages using your SSC Coin wallet balance? Downloads and commercial license keys will unlock immediately.',
      details: [
        {
          label: 'Packages',
          value: `${bagItems.length} item(s) — ${bagItems.map((i) => i.title).join(', ')}`,
        },
        { label: t.bag.totalDue, value: formatSSC(totalSSC) },
        { label: t.bag.yourBalance, value: formatSSC(coinBalanceSSC) },
        { label: 'Balance After', value: formatSSC(Math.max(0, coinBalanceSSC - totalSSC)) },
      ],
      confirmLabel: `${t.bag.completePurchase} (${formatSSC(totalSSC)})`,
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      await purchaseSources(bagItems.map((i) => i.id));
      setIsBagOpen(false);
      onSuccess();
    } catch (err) {
      setError(getReadableErrorMessage(err, 'Checkout failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleClearBag = async () => {
    if (bagItems.length === 0) return;
    const confirmed = await requestConfirm({
      title: 'Clear Shopping Bag',
      message: 'Remove all selected source packages from your bag?',
      details: [{ label: 'Items in Bag', value: `${bagItems.length} item(s)` }],
      tone: 'danger',
      confirmLabel: 'Clear Bag',
    });
    if (confirmed) {
      clearBag();
    }
  };

  return (
    <AnimatePresence>
      {isBagOpen && (
        <motion.div
          key="bag-drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          onClick={() => setIsBagOpen(false)}
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] flex justify-end"
        >
          <motion.div
            key="bag-drawer-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] bg-[#ffffff] h-full border-l border-[#dddddd] flex flex-col justify-between overflow-y-auto shadow-2xl"
          >
            <div>
              <div className="px-6 py-5 border-b border-[#dddddd] flex items-center justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.1em] text-[#636262]">
                    {t.bag.kicker}
                  </p>
                  <h2 className="font-display-serif text-[26px] text-[#333232]">
                    {t.bag.checkout} ({bagItems.length})
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  {bagItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => void handleClearBag()}
                      className="text-[11px] uppercase tracking-[0.06em] text-[#636262] hover:text-[#3a3a3a] underline cursor-pointer px-2 py-1"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsBagOpen(false)}
                    className="p-2 text-[#636262] hover:text-[#3a3a3a] cursor-pointer"
                    aria-label="Close bag"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-4">
                {bagItems.length === 0 ? (
                  <div className="py-12 text-center space-y-3">
                    <p className="text-[15px] text-[#636262]">{t.bag.empty}</p>
                    <button
                      type="button"
                      onClick={() => setIsBagOpen(false)}
                      className="text-[13px] text-[#3a3a3a] underline cursor-pointer"
                    >
                      {t.bag.continueBrowsing}
                    </button>
                  </div>
                ) : (
                  bagItems.map((item) => {
                    const effPrice = computeEffectivePriceSSC(item.priceKs, item.discountPercent);
                    return (
                      <div
                        key={item.id}
                        className="border-b border-[#e5e5e5] pb-4 flex items-start justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <p className="text-[11px] uppercase tracking-[0.08em] text-[#636262]">
                            {item.category} · v{item.version}
                          </p>
                          <p className="text-[15px] font-bold text-[#3a3a3a]">{item.title}</p>
                          <p className="text-[13px] text-[#636262]">{item.licenseType}</p>
                        </div>
                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <div className="text-right">
                            <span className="text-[14px] font-bold text-[#3a3a3a] tabular-nums block">
                              {formatSSC(effPrice)}
                            </span>
                            {item.discountPercent > 0 && (
                              <span className="text-[11px] text-[#9f9f9f] line-through tabular-nums">
                                {formatSSC(item.priceKs)}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromBag(item.id)}
                            className="text-[#9f9f9f] hover:text-[#3a3a3a] cursor-pointer"
                            aria-label={`Remove ${item.title}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {bagItems.length > 0 && (
              <form
                onSubmit={(e) => void handleCheckout(e)}
                className="p-6 bg-[#f5f5f5] border-t border-[#dddddd] space-y-4"
              >
                <div className="space-y-2 border-b border-[#dddddd] pb-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[13px] text-[#636262]">{t.bag.totalDue}</span>
                    <span className="text-[22px] font-bold text-[#333232] tabular-nums">
                      {formatSSC(totalSSC)}
                    </span>
                  </div>
                  {user && (
                    <div className="flex items-baseline justify-between text-[13px]">
                      <span className="text-[#636262] inline-flex items-center gap-1.5">
                        <Coins className="w-3.5 h-3.5" />
                        {t.bag.yourBalance}
                      </span>
                      <span
                        className={`font-bold tabular-nums ${
                          hasEnoughBalance ? 'text-[#3a3a3a]' : 'text-[#636262]'
                        }`}
                      >
                        {formatSSC(coinBalanceSSC)}
                      </span>
                    </div>
                  )}
                </div>

                {error && (
                  <div className="border border-[#3a3a3a] bg-[#ffffff] p-3 text-[12px] text-[#3a3a3a]">
                    {error}
                  </div>
                )}

                {user && !hasEnoughBalance && (
                  <div className="bg-[#ffffff] border border-[#cccccc] p-3.5 space-y-2.5 text-[12px] text-[#3a3a3a]">
                    <p>{t.bag.insufficientBalance}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setIsBagOpen(false);
                        setIsWalletOpen(true);
                      }}
                      className="ss-btn-outline w-full"
                    >
                      {t.bag.topUpWallet}
                    </button>
                  </div>
                )}

                {user ? (
                  <button
                    type="submit"
                    disabled={submitting || !hasEnoughBalance}
                    className="ss-btn-outline w-full"
                  >
                    {submitting
                      ? t.bag.processing
                      : `${t.bag.completePurchase} (${formatSSC(totalSSC)})`}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="ss-btn-outline w-full"
                  >
                    <GoogleGIcon />
                    <span>{t.bag.signInToCheckout}</span>
                  </button>
                )}
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
