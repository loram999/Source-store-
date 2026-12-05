import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, ExternalLink, FileText, Lock, ShieldCheck, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import {
  computeEffectivePriceSSC,
  downloadBase64File,
  downloadTextFile,
  formatBytes,
  formatSSC,
} from '../lib/format';
import { buildSourceGalleryList, partitionSourceDocuments } from '../lib/gallery';
import { getReadableErrorMessage, isSafeHttpsUrl } from '../lib/security';
import { SourceVisualFrame } from './SourceVisualFrame';
import type { SourceDocument, SourceProduct } from '../types';

interface SourceDetailModalProps {
  source: SourceProduct;
  onClose: () => void;
  onOpenLibrary: () => void;
}

export function SourceDetailModal({
  source,
  onClose,
  onOpenLibrary,
}: SourceDetailModalProps) {
  const {
    user,
    isAdmin,
    hasEntitlement,
    getEntitlement,
    addToBag,
    bagIds,
    fetchSourceDocuments,
    downloadPurchasedSource,
    signInWithGoogle,
    showNotice,
    t,
  } = useStore();

  const [docs, setDocs] = useState<SourceDocument[]>([]);
  const [selectedDocIdx, setSelectedDocIdx] = useState(0);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const owned = hasEntitlement(source.id) || isAdmin || source.sellerId === user?.uid;
  const entitlement = getEntitlement(source.id);
  const inBag = bagIds.includes(source.id);
  const isVerified = source.verificationStatus === 'verified';
  const effectivePrice = computeEffectivePriceSSC(source.priceKs, source.discountPercent);

  useEffect(() => {
    let active = true;
    setLoadingDocs(true);
    setSelectedImageIdx(0);
    void fetchSourceDocuments(source.id, source.sellerId)
      .then((res) => {
        if (active) {
          setDocs(res);
          setSelectedDocIdx(0);
        }
      })
      .finally(() => {
        if (active) setLoadingDocs(false);
      });
    return () => {
      active = false;
    };
  }, [source.id, source.sellerId, fetchSourceDocuments]);

  const { galleryDocs, sellingDocs } = useMemo(
    () => partitionSourceDocuments(docs),
    [docs]
  );

  const galleryImages = useMemo(
    () => buildSourceGalleryList(source.previewImageUrl, galleryDocs),
    [source.previewImageUrl, galleryDocs]
  );

  const safeImageIdx =
    galleryImages.length > 0 ? Math.min(selectedImageIdx, galleryImages.length - 1) : 0;
  const activeGalleryUrl = galleryImages[safeImageIdx]?.url ?? source.previewImageUrl;

  const handleDownload = async () => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    setDownloading(true);
    try {
      await downloadPurchasedSource(source);
    } catch (err) {
      showNotice(getReadableErrorMessage(err, 'Download unavailable.'), 'error');
    } finally {
      setDownloading(false);
    }
  };

  const activeDoc = sellingDocs[selectedDocIdx];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 10 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="bg-[#ffffff] border border-[#cccccc] w-full max-w-[1040px] max-h-[92vh] overflow-y-auto shadow-2xl"
      >
        <div className="sticky top-0 bg-[#ffffff] border-b border-[#dddddd] px-8 py-4 flex items-center justify-between z-10">
          <div className="flex flex-wrap items-center gap-3 text-[12px] tracking-[0.08em] uppercase text-[#636262]">
            <span>{source.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">v{source.version}</span>
            <span aria-hidden="true">·</span>
            <span
              className={`inline-flex items-center gap-1 ${
                isVerified ? 'text-[#3a3a3a] font-bold' : 'text-[#9f9f9f]'
              }`}
            >
              {isVerified && <ShieldCheck className="w-3.5 h-3.5" />}
              {isVerified ? t.catalog.verifiedLabel : t.catalog.unverifiedLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#636262] hover:text-[#3a3a3a] cursor-pointer"
            aria-label="Close source details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#e5e5e5]">
          <div className="lg:col-span-6 bg-[#f5f5f5] p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#e5e5e5]">
            <div className="space-y-3">
              <div className="relative">
                <SourceVisualFrame
                  source={{ ...source, previewImageUrl: activeGalleryUrl }}
                  aspectClass="aspect-[4/3]"
                />
                {galleryImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedImageIdx((prev) =>
                          prev <= 0 ? galleryImages.length - 1 : prev - 1
                        )
                      }
                      className="absolute left-2 top-1/2 -translate-y-1/2 bg-[#ffffff]/90 border border-[#cccccc] p-1.5 text-[#3a3a3a] hover:bg-[#ffffff] cursor-pointer"
                      aria-label="Previous showcase image"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedImageIdx((prev) => (prev + 1) % galleryImages.length)
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 bg-[#ffffff]/90 border border-[#cccccc] p-1.5 text-[#3a3a3a] hover:bg-[#ffffff] cursor-pointer"
                      aria-label="Next showcase image"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <span className="absolute bottom-2 right-2 bg-[#333333]/85 text-[#ffffff] text-[11px] tabular-nums px-2 py-0.5">
                      {safeImageIdx + 1} / {galleryImages.length}
                    </span>
                  </>
                )}
              </div>

              {galleryImages.length > 1 && (
                <div className="grid grid-cols-6 gap-2">
                  {galleryImages.map((img, idx) => (
                    <button
                      key={`${img.docId || 'thumb'}-${idx}`}
                      type="button"
                      onClick={() => setSelectedImageIdx(idx)}
                      className={`aspect-[4/3] overflow-hidden border cursor-pointer transition-opacity ${
                        idx === safeImageIdx
                          ? 'border-[#333333] ring-1 ring-[#333333] opacity-100'
                          : 'border-[#cccccc] opacity-70 hover:opacity-100'
                      }`}
                      aria-label={`View image ${idx + 1}`}
                    >
                      <img
                        src={img.url}
                        alt={img.name || `Preview ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 space-y-3">
              {source.livePreviewUrl && isSafeHttpsUrl(source.livePreviewUrl) && (
                <a
                  href={source.livePreviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ss-btn-outline w-full"
                >
                  <span>{t.detail.openLivePreview}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {source.previewNotes ? (
                <p className="text-[13px] text-[#636262] leading-relaxed">
                  {source.previewNotes}
                </p>
              ) : (
                <p className="text-[12px] text-[#9f9f9f]">
                  {galleryImages.length > 0 ? t.detail.previewProvided : t.detail.noPreview}
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <span className="text-[12px] text-[#636262]">
                  {t.detail.by} {source.sellerName}
                </span>
                {source.isNew && (
                  <span className="bg-[#afafaf] text-[#ffffff] rounded-[30px] px-2.5 py-0.5 text-[11px] tracking-[0.05em]">
                    NEW
                  </span>
                )}
              </div>

              <h2 className="font-display-serif text-[34px] leading-[1.1] text-[#333232]">
                {source.title}
              </h2>

              <p className="text-[15px] text-[#3a3a3a] leading-[1.6]">
                {source.description}
              </p>

              <div className="pt-2 border-t border-[#e5e5e5] space-y-2.5 text-[13px]">
                <div className="flex items-center justify-between">
                  <span className="text-[#636262]">{t.detail.license}</span>
                  <span className="text-[#3a3a3a] font-bold">{source.licenseType}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#636262]">{t.detail.deliverable}</span>
                  <span className="text-[#3a3a3a] tabular-nums">
                    {source.sourceFileName} ({formatBytes(source.sourceFileSizeBytes)})
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#636262]">{t.detail.stack}</span>
                  <span className="text-[#3a3a3a]">{source.techStack.join(' / ')}</span>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-[#dddddd] space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="text-[12px] uppercase tracking-[0.08em] text-[#636262]">
                  {t.detail.packagePrice}
                </span>
                <div className="text-right">
                  <span className="text-[24px] font-bold text-[#333232] tabular-nums">
                    {formatSSC(effectivePrice)}
                  </span>
                  {source.discountPercent > 0 && (
                    <div className="flex items-center justify-end gap-2 text-[12px] tabular-nums">
                      <span className="text-[#9f9f9f] line-through">
                        {formatSSC(source.priceKs)}
                      </span>
                      <span className="text-[#3a3a3a] font-bold">-{source.discountPercent}%</span>
                    </div>
                  )}
                </div>
              </div>

              {owned ? (
                <div className="space-y-3">
                  {entitlement && (
                    <div className="bg-[#f5f5f5] border border-[#dddddd] px-4 py-3 text-[12px] flex items-center justify-between">
                      <span className="text-[#636262]">{t.detail.licenseKey}</span>
                      <span className="font-mono text-[#3a3a3a] font-bold">
                        {entitlement.licenseKey}
                      </span>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={downloading}
                      onClick={() => void handleDownload()}
                      className="ss-btn-outline flex-1"
                    >
                      <Download className="w-4 h-4" />
                      <span>
                        {downloading ? t.detail.preparingArchive : t.detail.downloadSourceFile}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenLibrary();
                      }}
                      className="text-[13px] text-[#3a3a3a] underline px-3 py-2 cursor-pointer"
                    >
                      {t.detail.openLibrary}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      addToBag(source.id);
                      onClose();
                    }}
                    className="ss-btn-outline flex-1"
                  >
                    {inBag ? t.detail.viewInBag : t.detail.addToBagCheckout}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-8 bg-[#ffffff] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.1em] text-[#636262]">
                {t.detail.bundledDocsKicker}
              </p>
              <h3 className="font-display-serif text-[26px] text-[#333232]">
                {t.detail.bundledDocsTitle}
              </h3>
            </div>
            {!owned && (
              <span className="inline-flex items-center gap-1.5 text-[12px] text-[#636262]">
                <Lock className="w-3.5 h-3.5" />
                {t.detail.unlockNote}
              </span>
            )}
          </div>

          {loadingDocs ? (
            <p className="text-[13px] text-[#636262]">{t.detail.loadingDocs}</p>
          ) : sellingDocs.length === 0 ? (
            <p className="text-[13px] text-[#636262]">{t.detail.noDocsNote}</p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 space-y-2">
                {sellingDocs.map((docItem, idx) => (
                  <button
                    key={docItem.id}
                    type="button"
                    onClick={() => setSelectedDocIdx(idx)}
                    className={`w-full text-left p-4 border cursor-pointer transition-colors ${
                      selectedDocIdx === idx
                        ? 'bg-[#333333] text-[#ffffff] border-[#333333]'
                        : 'bg-[#f5f5f5] text-[#3a3a3a] border-[#e5e5e5] hover:border-[#3a3a3a]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.08em] opacity-75 mb-1">
                      <span>{docItem.docType}</span>
                      <FileText className="w-3.5 h-3.5" />
                    </div>
                    <p className="text-[14px] font-bold">{docItem.title}</p>
                    {docItem.summary && (
                      <p className="text-[12px] opacity-80 mt-1 line-clamp-2">
                        {docItem.summary}
                      </p>
                    )}
                  </button>
                ))}
              </div>

              <div className="lg:col-span-8 border border-[#dddddd] bg-[#f5f5f5] p-6 space-y-4">
                {activeDoc && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#dddddd] pb-3">
                      <div>
                        <h4 className="text-[16px] font-bold text-[#3a3a3a]">
                          {activeDoc.title}
                        </h4>
                        <p className="text-[12px] text-[#636262]">{activeDoc.summary}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (activeDoc.attachmentBase64 && owned) {
                            downloadBase64File(
                              activeDoc.attachmentBase64,
                              activeDoc.attachmentName || `${activeDoc.id}.txt`
                            );
                          } else {
                            downloadTextFile(
                              activeDoc.contentMarkdown || activeDoc.summary,
                              `${activeDoc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`
                            );
                          }
                        }}
                        className="ss-btn-outline text-[12px]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{t.detail.downloadDoc}</span>
                      </button>
                    </div>
                    <pre className="whitespace-pre-wrap font-ui-sans text-[14px] leading-[1.6] text-[#3a3a3a]">
                      {activeDoc.contentMarkdown || activeDoc.summary}
                    </pre>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
