import React, { useState } from 'react';
import { FileText, ImagePlus, Lock, Plus, Star, Trash2, Upload, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useStore, type NewSourceInput } from '../context/StoreContext';
import {
  compressImageFileToDataUrl,
  computeEffectivePriceSSC,
  fileToBase64,
  formatBytes,
  formatSSC,
  textToBase64,
} from '../lib/format';
import {
  buildSourceGalleryList,
  MAX_SOURCE_GALLERY_IMAGES,
  partitionSourceDocuments,
  serializeGalleryImagesToDocs,
  type GalleryImageEntry,
} from '../lib/gallery';
import {
  getReadableErrorMessage,
  sanitizeHttpsUrl,
  sanitizePreviewImageUrl,
} from '../lib/security';
import {
  SOURCE_CATEGORIES,
  type LicenseType,
  type SourceCategory,
  type SourceDocType,
  type SourceProduct,
} from '../types';

interface SourceFormModalProps {
  initialSource?: SourceProduct | null;
  onClose: () => void;
  onSaved?: (sourceId: string) => void;
}

const CATEGORIES: SourceCategory[] = [...SOURCE_CATEGORIES];

const LICENSES: LicenseType[] = [
  'Standard Commercial',
  'Extended Enterprise',
  'MIT Open Core',
  'Single Project',
];

const DOC_TYPES: { value: SourceDocType; label: string }[] = [
  { value: 'readme', label: 'README / Setup Guide' },
  { value: 'license', label: 'Commercial License' },
  { value: 'architecture', label: 'Architecture Spec' },
  { value: 'changelog', label: 'Version Changelog' },
  { value: 'terms', label: 'Terms & Conditions' },
  { value: 'other', label: 'Other Selling Document' },
];

export function SourceFormModal({ initialSource, onClose, onSaved }: SourceFormModalProps) {
  const { isAdmin, saveSourcePackage, fetchSourceDocuments, requestConfirm, t } = useStore();
  const isEditing = Boolean(initialSource);
  const isLockedVerified = Boolean(
    !isAdmin && isEditing && initialSource?.verificationStatus === 'verified'
  );

  const [title, setTitle] = useState(initialSource?.title || '');
  const [category, setCategory] = useState<SourceCategory>(
    initialSource?.category || 'Web Architecture'
  );
  const [tagline, setTagline] = useState(initialSource?.tagline || '');
  const [description, setDescription] = useState(initialSource?.description || '');
  const [priceKs, setPriceKs] = useState(String(initialSource?.priceKs ?? 45000));
  const [discountPercent, setDiscountPercent] = useState(
    String(initialSource?.discountPercent ?? 0)
  );
  const [version, setVersion] = useState(initialSource?.version || '1.0.0');
  const [techStackText, setTechStackText] = useState(
    initialSource?.techStack?.join(', ') || 'React, TypeScript, Tailwind CSS'
  );
  const [licenseType, setLicenseType] = useState<LicenseType>(
    initialSource?.licenseType || 'Standard Commercial'
  );
  const [isNew, setIsNew] = useState(initialSource?.isNew ?? true);
  const [published, setPublished] = useState(initialSource?.published ?? true);

  // Optional Preview Showcase Images & Links
  const [galleryImages, setGalleryImages] = useState<GalleryImageEntry[]>(() =>
    initialSource?.previewImageUrl
      ? [{ url: initialSource.previewImageUrl, name: 'Cover Image' }]
      : []
  );
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadingImages, setUploadingImages] = useState(false);
  const [livePreviewUrl, setLivePreviewUrl] = useState(initialSource?.livePreviewUrl || '');
  const [previewNotes, setPreviewNotes] = useState(initialSource?.previewNotes || '');

  // Source archive payload
  const [deliveryMode, setDeliveryMode] = useState<'inline' | 'url'>(
    initialSource?.sourceDeliveryMode || 'inline'
  );
  const [sourceFileName, setSourceFileName] = useState(initialSource?.sourceFileName || '');
  const [sourceFileSizeBytes, setSourceFileSizeBytes] = useState(
    initialSource?.sourceFileSizeBytes || 0
  );
  const [sourceFileType, setSourceFileType] = useState(
    initialSource?.sourceFileType || 'application/zip'
  );
  const [contentBase64, setContentBase64] = useState('');
  const [externalDownloadUrl, setExternalDownloadUrl] = useState('');

  // Selling documents
  const [documents, setDocuments] = useState<NewSourceInput['documents']>([
    {
      title: 'Setup & Deployment Guide',
      docType: 'readme',
      summary: 'Environment variables, install steps, and production build checklist.',
      contentMarkdown:
        '# Setup & Deployment Guide\n\n## Installation\n1. Extract the source archive.\n2. Run `npm install`.\n3. Copy `.env.example` to `.env`.\n4. Run `npm run build`.',
      attachmentName: '',
      attachmentBase64: '',
      isPublicPreview: true,
    },
    {
      title: 'Commercial Source License',
      docType: 'license',
      summary: 'Standard usage permissions, client deployment rights, and redistribution terms.',
      contentMarkdown:
        '# Commercial Source License\n\nGrants single-entity commercial deployment rights for production applications.',
      attachmentName: '',
      attachmentBase64: '',
      isPublicPreview: true,
    },
  ]);

  const [loadedExistingDocs, setLoadedExistingDocs] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (initialSource && !loadedExistingDocs) {
      setLoadedExistingDocs(true);
      void fetchSourceDocuments(initialSource.id, initialSource.sellerId).then((docs) => {
        const { galleryDocs, sellingDocs } = partitionSourceDocuments(docs);
        const mergedGallery = buildSourceGalleryList(initialSource.previewImageUrl || '', galleryDocs);
        if (mergedGallery.length > 0) {
          setGalleryImages(mergedGallery);
        }
        if (sellingDocs.length > 0) {
          setDocuments(
            sellingDocs.map((d) => ({
              id: d.id,
              title: d.title,
              docType: d.docType,
              summary: d.summary,
              contentMarkdown: d.contentMarkdown,
              attachmentName: d.attachmentName,
              attachmentBase64: d.attachmentBase64,
              isPublicPreview: d.isPublicPreview,
            }))
          );
        }
      });
    }
  }, [initialSource, loadedExistingDocs, fetchSourceDocuments]);

  const handleSourceFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 520 * 1024) {
      setError(
        'Direct archive uploads are capped at 520 KB for instant Firestore delivery. For larger archives, switch to External Archive URL mode.'
      );
      return;
    }
    try {
      const b64 = await fileToBase64(file);
      setDeliveryMode('inline');
      setSourceFileName(file.name);
      setSourceFileSizeBytes(file.size);
      setSourceFileType(file.type || 'application/octet-stream');
      setContentBase64(b64);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read source file.');
    }
  };

  const handleGalleryImageFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError('');
    const remainingSlots = MAX_SOURCE_GALLERY_IMAGES - galleryImages.length;
    if (remainingSlots <= 0) {
      setError(`Maximum ${MAX_SOURCE_GALLERY_IMAGES} showcase images allowed per source.`);
      return;
    }

    const picked = Array.from(fileList).slice(0, remainingSlots);
    setUploadingImages(true);
    try {
      const nextEntries: GalleryImageEntry[] = [];
      for (const file of picked) {
        const compressedUrl = await compressImageFileToDataUrl(file, {
          maxDimension: 1280,
          maxDataUrlLength: 200_000,
        });
        nextEntries.push({
          url: compressedUrl,
          name: file.name,
        });
      }
      setGalleryImages((prev) =>
        [...prev, ...nextEntries].slice(0, MAX_SOURCE_GALLERY_IMAGES)
      );
      if (fileList.length > remainingSlots) {
        setError(
          `Added ${picked.length} image(s). Maximum ${MAX_SOURCE_GALLERY_IMAGES} images allowed per source.`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process selected image(s).');
    } finally {
      setUploadingImages(false);
    }
  };

  const handleAddImageUrl = () => {
    setError('');
    const raw = imageUrlInput.trim();
    if (!raw) return;
    if (galleryImages.length >= MAX_SOURCE_GALLERY_IMAGES) {
      setError(`Maximum ${MAX_SOURCE_GALLERY_IMAGES} showcase images allowed per source.`);
      return;
    }
    try {
      const safe = sanitizePreviewImageUrl(raw);
      if (!safe) return;
      if (galleryImages.some((g) => g.url === safe)) {
        setImageUrlInput('');
        return;
      }
      setGalleryImages((prev) => [...prev, { url: safe, name: 'External Image' }]);
      setImageUrlInput('');
    } catch (err) {
      setError(getReadableErrorMessage(err, 'Invalid image URL.'));
    }
  };

  const setAsCoverImage = (idx: number) => {
    if (idx <= 0 || idx >= galleryImages.length) return;
    setGalleryImages((prev) => {
      const next = [...prev];
      const [chosen] = next.splice(idx, 1);
      return [chosen, ...next];
    });
  };

  const removeGalleryImage = (idx: number) => {
    setGalleryImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleDocAttachment = async (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 250 * 1024) {
      setError('Document attachment must be under 250 KB.');
      return;
    }
    try {
      const b64 = await fileToBase64(file);
      setDocuments((prev) =>
        prev.map((d, i) =>
          i === idx ? { ...d, attachmentName: file.name, attachmentBase64: b64 } : d
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read attachment file.');
    }
  };

  const addDocumentRow = () => {
    setDocuments((prev) => [
      ...prev,
      {
        title: 'Additional Selling Document',
        docType: 'other',
        summary: '',
        contentMarkdown: '',
        attachmentName: '',
        attachmentBase64: '',
        isPublicPreview: true,
      },
    ]);
  };

  const removeDocumentRow = (idx: number) => {
    setDocuments((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (title.trim().length < 2) {
      setError('Source title must be at least 2 characters.');
      return;
    }

    const parsedPrice = isLockedVerified
      ? initialSource!.priceKs
      : Number(priceKs);
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setError('Enter a valid price in SSC (0 or higher).');
      return;
    }

    const parsedDiscount = Math.min(90, Math.max(0, Math.round(Number(discountPercent) || 0)));

    let finalFileName = sourceFileName.trim();
    let finalBase64 = contentBase64;
    let finalSize = sourceFileSizeBytes;
    let finalMime = sourceFileType;

    if (deliveryMode === 'inline') {
      if (!isEditing && !finalBase64) {
        // Generate clean starter package manifest if admin/seller didn't attach binary yet
        const generatedName = `${title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')}-v${version || '1.0.0'}.txt`;
        const manifestText = `Source Package: ${title}\nCategory: ${category}\nVersion: ${version}\nLicense: ${licenseType}\n\n${description}`;
        finalFileName = finalFileName || generatedName;
        finalBase64 = textToBase64(manifestText);
        finalSize = manifestText.length;
        finalMime = 'text/plain';
      }
      if (!finalFileName) {
        finalFileName = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-package.zip`;
      }
    } else {
      if (!externalDownloadUrl.trim() && !isEditing) {
        setError('Provide an external repository or archive download URL.');
        return;
      }
      finalFileName = finalFileName || 'external-source-archive.zip';
      finalMime = 'application/zip';
    }

    let safePreviewImage = '';
    let safeLiveUrl = '';
    let safeExternalUrl = '';
    try {
      safePreviewImage = galleryImages[0]?.url
        ? sanitizePreviewImageUrl(galleryImages[0].url)
        : '';
      safeLiveUrl = sanitizeHttpsUrl(livePreviewUrl);
      safeExternalUrl = deliveryMode === 'url' ? sanitizeHttpsUrl(externalDownloadUrl) : '';
    } catch (urlErr) {
      setError(getReadableErrorMessage(urlErr, 'Invalid URL. Only https:// URLs are allowed.'));
      return;
    }

    const extraGalleryDocs = serializeGalleryImagesToDocs(galleryImages.slice(1));
    const combinedDocuments: NewSourceInput['documents'] = [
      ...extraGalleryDocs,
      ...documents,
    ];

    const effectivePrice = computeEffectivePriceSSC(parsedPrice, parsedDiscount);
    const confirmed = await requestConfirm({
      title: isEditing ? 'Confirm Source Update' : 'Confirm Source Publication',
      message: isEditing
        ? 'Save these updated details, pricing, and documents to this source listing?'
        : 'Publish this source package to the Source Store marketplace?',
      details: [
        { label: 'Title', value: title.trim() },
        { label: 'Category', value: category },
        { label: 'Base Price', value: formatSSC(parsedPrice) },
        { label: 'Discount / Net', value: `${parsedDiscount}% · ${formatSSC(effectivePrice)}` },
        { label: 'Visibility', value: published ? 'Public in Catalog' : 'Saved as Draft' },
        { label: 'Images', value: `${galleryImages.length} showcase image(s)` },
        { label: 'Documents', value: `${documents.length} document(s)` },
      ],
      confirmLabel: isEditing ? 'Save Changes' : 'Publish Source Package',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      const id = await saveSourcePackage({
        id: initialSource?.id,
        title: title.trim(),
        category,
        tagline: tagline.trim() || `${category} architecture ready for production deployment.`,
        description: description.trim() || tagline.trim(),
        priceKs: parsedPrice,
        discountPercent: parsedDiscount,
        version: version.trim() || '1.0.0',
        techStack: techStackText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 10),
        licenseType,
        isNew,
        published,
        previewImageUrl: safePreviewImage,
        livePreviewUrl: safeLiveUrl,
        previewNotes: previewNotes.trim(),
        sourceFileName: finalFileName,
        sourceFileSizeBytes: finalSize,
        sourceFileType: finalMime,
        sourceDeliveryMode: deliveryMode,
        contentBase64: finalBase64,
        externalDownloadUrl: safeExternalUrl,
        documents: combinedDocuments,
      });
      onSaved?.(id);
      onClose();
    } catch (err) {
      setError(getReadableErrorMessage(err, 'Failed to save source package.'));
    } finally {
      setSubmitting(false);
    }
  };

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
        className="bg-[#ffffff] border border-[#cccccc] w-full max-w-[880px] max-h-[92vh] overflow-y-auto shadow-2xl"
      >
        <div className="sticky top-0 bg-[#ffffff] border-b border-[#dddddd] px-8 py-5 flex items-center justify-between z-10">
          <div>
            <p className="text-[11px] uppercase tracking-[0.1em] text-[#636262]">
              {isEditing ? 'Edit Source Listing' : 'Upload Source Package'}
            </p>
            <h2 className="font-display-serif text-[28px] leading-tight text-[#333232]">
              {isEditing ? initialSource?.title : 'New Source Architecture'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#636262] hover:text-[#3a3a3a] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-8 space-y-8">
          {error && (
            <div className="border border-[#3a3a3a] bg-[#f5f5f5] p-4 text-[13px] text-[#3a3a3a]">
              {error}
            </div>
          )}

          {/* Core Details */}
          <section className="space-y-4">
            <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#3a3a3a] border-b border-[#e5e5e5] pb-2">
              01. Core Specification & Pricing
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-[12px] text-[#636262] mb-1.5">Source Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Minimal SaaS Billing Kit"
                  className="ss-input"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#636262] mb-1.5">Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SourceCategory)}
                  className="ss-input"
                >
                  {!CATEGORIES.includes(category) && <option value={category}>{category}</option>}
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] text-[#636262] mb-1.5">
                    Base Price (SSC) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    required
                    disabled={isLockedVerified}
                    value={priceKs}
                    onChange={(e) => setPriceKs(e.target.value)}
                    className={`ss-input tabular-nums ${
                      isLockedVerified ? 'bg-[#f5f5f5] text-[#636262] cursor-not-allowed' : ''
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#636262] mb-1.5">
                    Discount (%) · Net:{' '}
                    {formatSSC(
                      computeEffectivePriceSSC(Number(priceKs) || 0, Number(discountPercent) || 0)
                    )}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={90}
                    step={1}
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(e.target.value)}
                    className="ss-input tabular-nums"
                  />
                </div>
              </div>
              {isLockedVerified && (
                <div className="md:col-span-2 bg-[#f5f5f5] border border-[#dddddd] px-4 py-2.5 text-[12px] text-[#3a3a3a] flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.seller.verifiedLockNote}</span>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] text-[#636262] mb-1.5">Version</label>
                  <input
                    type="text"
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    placeholder="1.0.0"
                    className="ss-input"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#636262] mb-1.5">License Type</label>
                  <select
                    value={licenseType}
                    onChange={(e) => setLicenseType(e.target.value as LicenseType)}
                    className="ss-input"
                  >
                    {LICENSES.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[12px] text-[#636262] mb-1.5">Tagline</label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="One-line summary displayed on catalog cards"
                className="ss-input"
              />
            </div>

            <div>
              <label className="block text-[12px] text-[#636262] mb-1.5">
                Architecture Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain modules, architectural patterns, and deployment target..."
                className="ss-input"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
              <div>
                <label className="block text-[12px] text-[#636262] mb-1.5">
                  Tech Stack (comma separated)
                </label>
                <input
                  type="text"
                  value={techStackText}
                  onChange={(e) => setTechStackText(e.target.value)}
                  placeholder="React, TypeScript, Express, Firestore"
                  className="ss-input"
                />
              </div>
              <div className="flex items-center gap-6 pt-4">
                <label className="inline-flex items-center gap-2 text-[13px] text-[#3a3a3a] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={published}
                    onChange={(e) => setPublished(e.target.checked)}
                    className="accent-[#333333]"
                  />
                  Published in Catalog
                </label>
                <label className="inline-flex items-center gap-2 text-[13px] text-[#3a3a3a] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isNew}
                    onChange={(e) => setIsNew(e.target.checked)}
                    className="accent-[#333333]"
                  />
                  Show NEW Badge
                </label>
              </div>
            </div>
          </section>

          {/* Source File Upload */}
          <section className="space-y-4 bg-[#f5f5f5] p-6 border border-[#e5e5e5]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#3a3a3a]">
                02. Source File Upload
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDeliveryMode('inline')}
                  className={`px-3 py-1.5 text-[12px] border cursor-pointer ${
                    deliveryMode === 'inline'
                      ? 'bg-[#333333] text-white border-[#333333]'
                      : 'bg-white text-[#3a3a3a] border-[#cccccc]'
                  }`}
                >
                  Direct File Upload
                </button>
                <button
                  type="button"
                  onClick={() => setDeliveryMode('url')}
                  className={`px-3 py-1.5 text-[12px] border cursor-pointer ${
                    deliveryMode === 'url'
                      ? 'bg-[#333333] text-white border-[#333333]'
                      : 'bg-white text-[#3a3a3a] border-[#cccccc]'
                  }`}
                >
                  External Archive URL
                </button>
              </div>
            </div>

            {deliveryMode === 'inline' ? (
              <div className="space-y-3">
                <label className="flex items-center justify-between border border-dashed border-[#9f9f9f] bg-white p-4 cursor-pointer hover:border-[#333333]">
                  <div className="flex items-center gap-3">
                    <Upload className="w-4 h-4 text-[#636262]" />
                    <div>
                      <p className="text-[14px] font-bold text-[#3a3a3a]">
                        {sourceFileName || 'Choose source archive (.zip, .tar.gz, .json, .tsx, .txt)'}
                      </p>
                      <p className="text-[12px] text-[#636262]">
                        {sourceFileSizeBytes > 0
                          ? `${formatBytes(sourceFileSizeBytes)} · ${sourceFileType}`
                          : 'Max 520 KB direct upload (stored securely in protected payload collection)'}
                      </p>
                    </div>
                  </div>
                  <span className="ss-btn-outline text-[12px]">Browse File</span>
                  <input
                    type="file"
                    onChange={(e) => void handleSourceFileSelect(e)}
                    className="hidden"
                  />
                </label>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] text-[#636262] mb-1.5">
                    Archive File Name
                  </label>
                  <input
                    type="text"
                    value={sourceFileName}
                    onChange={(e) => setSourceFileName(e.target.value)}
                    placeholder="enterprise-kit-v2.zip"
                    className="ss-input"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#636262] mb-1.5">
                    Protected Download / Repo URL
                  </label>
                  <input
                    type="url"
                    value={externalDownloadUrl}
                    onChange={(e) => setExternalDownloadUrl(e.target.value)}
                    placeholder="https://releases.example.com/kit-v2.zip"
                    className="ss-input"
                  />
                </div>
              </div>
            )}
          </section>

          {/* Showcase Images & Preview */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e5e5] pb-2">
              <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#3a3a3a]">
                03. Preview Showcase &amp; Images ({galleryImages.length}/{MAX_SOURCE_GALLERY_IMAGES})
              </h3>
              <span className="text-[12px] text-[#636262]">
                Upload up to {MAX_SOURCE_GALLERY_IMAGES} images (auto-compressed). First image is the Cover.
              </span>
            </div>

            <div className="space-y-4 bg-[#f5f5f5] border border-[#e5e5e5] p-5">
              <div className="flex flex-col sm:flex-row gap-3">
                <label className="flex-1 flex items-center justify-between gap-3 border border-dashed border-[#9f9f9f] bg-[#ffffff] px-4 py-3 cursor-pointer hover:border-[#333333]">
                  <div className="flex items-center gap-3 min-w-0">
                    <ImagePlus className="w-4 h-4 text-[#3a3a3a] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-[#3a3a3a] truncate">
                        {uploadingImages
                          ? 'Compressing & preparing images...'
                          : galleryImages.length >= MAX_SOURCE_GALLERY_IMAGES
                            ? `Maximum ${MAX_SOURCE_GALLERY_IMAGES} images attached`
                            : 'Upload Showcase Images (PNG, JPG, WEBP)'}
                      </p>
                      <p className="text-[11px] text-[#636262]">
                        Select multiple screenshots at once — large phone photos resize automatically
                      </p>
                    </div>
                  </div>
                  <span className="ss-btn-outline text-[12px] shrink-0">
                    {uploadingImages ? 'Processing...' : 'Choose Images'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploadingImages || galleryImages.length >= MAX_SOURCE_GALLERY_IMAGES}
                    onChange={(e) => {
                      void handleGalleryImageFiles(e.target.files);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex gap-2">
                <input
                  type="url"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddImageUrl();
                    }
                  }}
                  placeholder="Or paste https:// image URL and click Add..."
                  className="ss-input bg-[#ffffff]"
                />
                <button
                  type="button"
                  onClick={handleAddImageUrl}
                  disabled={!imageUrlInput.trim() || galleryImages.length >= MAX_SOURCE_GALLERY_IMAGES}
                  className="ss-btn-outline shrink-0 disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" /> Add URL
                </button>
              </div>

              {galleryImages.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                  {galleryImages.map((img, idx) => {
                    const isCover = idx === 0;
                    return (
                      <div
                        key={`${img.docId || 'img'}-${idx}`}
                        className={`bg-[#ffffff] border p-2 space-y-2 ${
                          isCover ? 'border-[#333333]' : 'border-[#dddddd]'
                        }`}
                      >
                        <div className="aspect-[4/3] bg-[#f5f5f5] overflow-hidden relative border border-[#e5e5e5]">
                          <img
                            src={img.url}
                            alt={img.name || `Showcase ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          {isCover && (
                            <span className="absolute top-1.5 left-1.5 bg-[#333333] text-[#ffffff] text-[10px] uppercase tracking-[0.06em] px-2 py-0.5 font-bold">
                              Cover
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          {isCover ? (
                            <span className="text-[#3a3a3a] font-bold inline-flex items-center gap-1">
                              <Star className="w-3 h-3 fill-current" /> Main Cover
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setAsCoverImage(idx)}
                              className="text-[#3a3a3a] underline cursor-pointer hover:text-[#000000]"
                            >
                              Set as Cover
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeGalleryImage(idx)}
                            className="text-[#636262] hover:text-[#3a3a3a] cursor-pointer p-0.5"
                            aria-label={`Remove image ${idx + 1}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-[12px] text-[#636262] mb-1.5">
                  Live Demo URL (Optional)
                </label>
                <input
                  type="url"
                  value={livePreviewUrl}
                  onChange={(e) => setLivePreviewUrl(e.target.value)}
                  placeholder="https://demo.example.com"
                  className="ss-input"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#636262] mb-1.5">
                  Preview Notes (Optional)
                </label>
                <input
                  type="text"
                  value={previewNotes}
                  onChange={(e) => setPreviewNotes(e.target.value)}
                  placeholder="Walkthrough notes, demo credentials, or viewport specs"
                  className="ss-input"
                />
              </div>
            </div>
          </section>

          {/* Selling Documents */}
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#e5e5e5] pb-2">
              <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#3a3a3a]">
                04. Selling Documents (README, License, Changelog, Specs)
              </h3>
              <button
                type="button"
                onClick={addDocumentRow}
                className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#3a3a3a] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Document
              </button>
            </div>

            <div className="space-y-4">
              {documents.map((docItem, idx) => (
                <div
                  key={idx}
                  className="border border-[#dddddd] bg-[#ffffff] p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-[12px] font-bold text-[#3a3a3a]">
                      <FileText className="w-4 h-4 text-[#636262]" />
                      <span>Document {idx + 1}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <label className="inline-flex items-center gap-1.5 text-[12px] text-[#636262] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={docItem.isPublicPreview}
                          onChange={(e) =>
                            setDocuments((prev) =>
                              prev.map((d, i) =>
                                i === idx ? { ...d, isPublicPreview: e.target.checked } : d
                              )
                            )
                          }
                          className="accent-[#333333]"
                        />
                        Public Preview
                      </label>
                      {documents.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeDocumentRow(idx)}
                          className="text-[#636262] hover:text-[#3a3a3a] cursor-pointer"
                          aria-label="Remove document"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input
                      type="text"
                      value={docItem.title}
                      onChange={(e) =>
                        setDocuments((prev) =>
                          prev.map((d, i) => (i === idx ? { ...d, title: e.target.value } : d))
                        )
                      }
                      placeholder="Document title"
                      className="ss-input"
                    />
                    <select
                      value={docItem.docType}
                      onChange={(e) =>
                        setDocuments((prev) =>
                          prev.map((d, i) =>
                            i === idx ? { ...d, docType: e.target.value as SourceDocType } : d
                          )
                        )
                      }
                      className="ss-input"
                    >
                      {DOC_TYPES.map((dt) => (
                        <option key={dt.value} value={dt.value}>
                          {dt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <input
                    type="text"
                    value={docItem.summary}
                    onChange={(e) =>
                      setDocuments((prev) =>
                        prev.map((d, i) => (i === idx ? { ...d, summary: e.target.value } : d))
                      )
                    }
                    placeholder="Short summary for buyers"
                    className="ss-input"
                  />

                  <textarea
                    rows={3}
                    value={docItem.contentMarkdown}
                    onChange={(e) =>
                      setDocuments((prev) =>
                        prev.map((d, i) =>
                          i === idx ? { ...d, contentMarkdown: e.target.value } : d
                        )
                      )
                    }
                    placeholder="Document contents (Markdown or plain text)..."
                    className="ss-input font-mono text-[13px]"
                  />

                  <div className="flex items-center justify-between gap-4 text-[12px] text-[#636262]">
                    <span>
                      {docItem.attachmentName
                        ? `Attached: ${docItem.attachmentName}`
                        : 'Optional file attachment (.pdf, .md, .txt)'}
                    </span>
                    <label className="underline cursor-pointer text-[#3a3a3a]">
                      Attach Document File
                      <input
                        type="file"
                        onChange={(e) => void handleDocAttachment(idx, e)}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="flex items-center justify-end gap-4 pt-4 border-t border-[#dddddd]">
            <button
              type="button"
              onClick={onClose}
              className="text-[13px] text-[#3a3a3a] underline cursor-pointer px-4 py-2"
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="ss-btn-outline">
              {submitting
                ? 'Saving Package...'
                : isEditing
                  ? 'Save Changes'
                  : 'Publish Source Package'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
