import { useState } from 'react';
import { Download, KeyRound } from 'lucide-react';
import { motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { formatKs, formatTimestamp } from '../lib/format';
import { getReadableErrorMessage } from '../lib/security';
import { GoogleGIcon } from './GoogleGIcon';
import { SourceVisualFrame } from './SourceVisualFrame';
import type { SourceProduct } from '../types';

interface LibraryViewProps {
  onSelectSource: (source: SourceProduct) => void;
}

export function LibraryView({ onSelectSource }: LibraryViewProps) {
  const {
    user,
    signInWithGoogle,
    entitlements,
    sources,
    myOrders,
    downloadPurchasedSource,
    showNotice,
    t,
  } = useStore();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const ownedItems = entitlements
    .map((ent) => ({
      entitlement: ent,
      source: sources.find((s) => s.id === ent.sourceId),
    }))
    .filter((pair): pair is { entitlement: typeof pair.entitlement; source: SourceProduct } =>
      Boolean(pair.source)
    );

  const handleDownload = async (source: SourceProduct) => {
    setDownloadingId(source.id);
    try {
      await downloadPurchasedSource(source);
    } catch (err) {
      showNotice(getReadableErrorMessage(err, 'Download failed.'), 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="bg-[#ffffff] min-h-[75vh]">
      <section className="bg-[#333333] text-[#ffffff] py-14">
        <div className="max-w-[1200px] mx-auto px-6 space-y-3">
          <p className="text-[12px] tracking-[0.12em] uppercase text-[#afafaf]">
            {t.library.kicker}
          </p>
          <h1 className="font-display-serif text-[40px] leading-[1.1] tracking-[0.06em]">
            {t.library.title}
          </h1>
          <p className="text-[15px] text-[#dddddd] max-w-[600px]">{t.library.subtitle}</p>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-6 py-12 space-y-12">
        {!user ? (
          <div className="bg-[#f5f5f5] border border-[#e5e5e5] p-12 text-center space-y-4">
            <h2 className="font-display-serif text-[28px] text-[#333232]">
              {t.library.signInTitle}
            </h2>
            <p className="text-[14px] text-[#636262]">{t.library.signInDesc}</p>
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="ss-btn-outline"
            >
              <GoogleGIcon />
              <span>{t.library.signInBtn}</span>
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-6">
              <h2 className="font-display-serif text-[28px] text-[#333232] border-b border-[#e5e5e5] pb-3">
                {t.library.unlockedPackages} ({ownedItems.length})
              </h2>

              {ownedItems.length === 0 ? (
                <div className="bg-[#f5f5f5] border border-[#e5e5e5] p-10 text-center">
                  <p className="text-[15px] text-[#636262]">{t.library.emptyPackages}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {ownedItems.map(({ entitlement, source }, idx) => (
                    <motion.div
                      key={entitlement.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.26,
                        delay: Math.min(idx * 0.04, 0.2),
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      whileHover={{ y: -3 }}
                      className="border border-[#e5e5e5] bg-[#ffffff] flex flex-col justify-between transition-shadow hover:shadow-md"
                    >
                      <div>
                        <SourceVisualFrame source={source} aspectClass="aspect-[4/3]" />
                        <div className="p-6 space-y-3">
                          <p className="text-[11px] uppercase tracking-[0.08em] text-[#636262]">
                            {source.category} · v{source.version}
                          </p>
                          <h3 className="text-[17px] font-bold text-[#3a3a3a]">
                            {source.title}
                          </h3>
                          <div className="bg-[#f5f5f5] border border-[#e5e5e5] px-3 py-2 flex items-center justify-between text-[12px]">
                            <span className="inline-flex items-center gap-1.5 text-[#636262]">
                              <KeyRound className="w-3.5 h-3.5" />
                              {t.library.licenseLabel}
                            </span>
                            <span className="font-mono font-bold text-[#3a3a3a]">
                              {entitlement.licenseKey}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="p-6 pt-0 flex items-center gap-3">
                        <button
                          type="button"
                          disabled={downloadingId === source.id}
                          onClick={() => void handleDownload(source)}
                          className="ss-btn-outline flex-1"
                        >
                          <Download className="w-4 h-4" />
                          <span>
                            {downloadingId === source.id
                              ? t.library.downloading
                              : t.library.download}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectSource(source)}
                          className="text-[13px] underline text-[#3a3a3a] cursor-pointer px-2"
                        >
                          {t.library.docs}
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-4">
              <h2 className="font-display-serif text-[28px] text-[#333232] border-b border-[#e5e5e5] pb-3">
                {t.library.orderHistory}
              </h2>
              {myOrders.length === 0 ? (
                <p className="text-[14px] text-[#636262]">{t.library.noOrders}</p>
              ) : (
                <div className="overflow-x-auto border border-[#e5e5e5]">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-[#f5f5f5] border-b border-[#e5e5e5] text-[12px] uppercase tracking-[0.08em] text-[#636262]">
                      <tr>
                        <th className="py-3 px-4">Order ID</th>
                        <th className="py-3 px-4">Source</th>
                        <th className="py-3 px-4">Method</th>
                        <th className="py-3 px-4">Reference</th>
                        <th className="py-3 px-4">Amount</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e5e5e5] text-[14px]">
                      {myOrders.map((ord) => (
                        <tr key={ord.id}>
                          <td className="py-3 px-4 font-mono text-[12px]">{ord.id}</td>
                          <td className="py-3 px-4 font-bold">{ord.sourceTitle}</td>
                          <td className="py-3 px-4 text-[#636262]">{ord.paymentMethod}</td>
                          <td className="py-3 px-4 font-mono text-[12px]">
                            {ord.paymentReference}
                          </td>
                          <td className="py-3 px-4 tabular-nums font-bold">
                            {formatKs(ord.amountKs)}
                          </td>
                          <td className="py-3 px-4 uppercase text-[12px]">{ord.status}</td>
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
          </>
        )}
      </section>
    </div>
  );
}
