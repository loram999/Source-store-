import { useMemo, useState } from 'react';
import { ArrowRight, Search, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { computeEffectivePriceSSC, formatSSC } from '../lib/format';
import { HERO_IMAGE_PATH } from '../lib/seedData';
import { BrandLogo } from './BrandLogo';
import { SourceVisualFrame } from './SourceVisualFrame';
import { SOURCE_CATEGORIES, type AppView, type SourceCategory, type SourceProduct } from '../types';

interface CatalogViewProps {
  onSelectSource: (source: SourceProduct) => void;
  onNavigate: (view: AppView) => void;
}

const FILTER_CATEGORIES: ('All' | SourceCategory)[] = ['All', ...SOURCE_CATEGORIES];

export function CatalogView({ onSelectSource, onNavigate }: CatalogViewProps) {
  const { user, sources, settings, addToBag, hasEntitlement, isActiveSeller, t } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | SourceCategory>('All');
  const [verificationFilter, setVerificationFilter] = useState<'all' | 'verified' | 'unverified'>('all');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const filteredSources = useMemo(() => {
    return sources.filter((src) => {
      const matchesCat = selectedCategory === 'All' || src.category === selectedCategory;
      const matchesVerification =
        verificationFilter === 'all' || src.verificationStatus === verificationFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        src.title.toLowerCase().includes(q) ||
        src.tagline.toLowerCase().includes(q) ||
        src.category.toLowerCase().includes(q) ||
        src.techStack.some((tech) => tech.toLowerCase().includes(q));
      return matchesCat && matchesVerification && matchesQuery;
    });
  }, [sources, selectedCategory, verificationFilter, searchQuery]);

  return (
    <div>
      {/* 1. Hero Dark Section (#333333) */}
      <section className="bg-[#333333] text-[#ffffff]">
        <div className="max-w-[1200px] mx-auto px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-center space-y-6"
          >
            <p className="text-[12px] tracking-[0.14em] uppercase text-[#afafaf]">
              {t.hero.kickerPrefix} · {settings.storeTagline}
            </p>
            <h1 className="font-display-serif text-[36px] sm:text-[42px] font-normal leading-[1.1] tracking-[0.06em] text-balance">
              {t.hero.headline}
            </h1>
            <p className="text-[15px] leading-[1.65] text-[#dddddd] max-w-[520px]">
              {t.hero.subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-6 pt-2">
              <a href="#catalog-grid" className="ss-btn-outline-dark">
                <span>{t.hero.exploreCatalog}</span>
              </a>
              <button
                type="button"
                onClick={() => onNavigate('seller')}
                className="text-[13px] text-[#ffffff] underline underline-offset-4 hover:opacity-80 cursor-pointer"
              >
                {isActiveSeller
                  ? t.hero.openSellerStudio
                  : `${t.hero.becomeSeller} · ${formatSSC(settings.sellerServicePriceKs)}`}
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            {!heroImgFailed ? (
              <div className="w-full h-full min-h-[280px] lg:min-h-[380px] bg-[#2a2a2a] overflow-hidden">
                <img
                  src={HERO_IMAGE_PATH}
                  alt="Monochrome architectural modular source vault"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                />
              </div>
            ) : (
              <div className="w-full h-full min-h-[280px] border border-[#636262] flex items-center justify-center p-12">
                <BrandLogo variant="dark" size="lg" />
              </div>
            )}
          </motion.div>
        </div>
      </section>

      {/* 2. Featured Collection Grid (#ffffff) */}
      <section id="catalog-grid" className="bg-[#ffffff] py-16 lg:py-20">
        <div className="max-w-[1200px] mx-auto px-6 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#e5e5e5] pb-8">
            <div className="space-y-2">
              <p className="text-[13px] tracking-[0.1em] uppercase text-[#636262]">
                {t.catalog.verifiedInventory}
              </p>
              <h2 className="font-display-serif text-[32px] font-normal leading-[1.2] text-[#333232]">
                {t.catalog.featuredSources}
              </h2>
            </div>

            <div className="w-full md:w-[320px] relative">
              <Search className="w-4 h-4 text-[#9f9f9f] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.catalog.searchPlaceholder}
                className="ss-input pl-10"
                aria-label="Search sources"
              />
            </div>
          </div>

          {/* Verification Filter & Category Filter Tabs */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {(['all', 'verified', 'unverified'] as const).map((status) => {
                  const active = verificationFilter === status;
                  const label =
                    status === 'all'
                      ? t.catalog.allVerification
                      : status === 'verified'
                        ? t.catalog.verifiedOnly
                        : t.catalog.unverifiedOnly;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setVerificationFilter(status)}
                      className={`px-3 py-1.5 text-[12px] border rounded-[2px] whitespace-nowrap cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#333333] text-[#ffffff] border-[#333333] font-bold'
                          : 'bg-[#f5f5f5] text-[#636262] border-[#dddddd] hover:border-[#3a3a3a] hover:text-[#3a3a3a]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <span className="text-[12px] text-[#636262] tabular-nums">
                {filteredSources.length} / {sources.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {FILTER_CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 text-[12px] border rounded-[2px] whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#333333] text-[#ffffff] border-[#333333] font-bold'
                        : 'bg-[#ffffff] text-[#636262] border-[#dddddd] hover:border-[#3a3a3a] hover:text-[#3a3a3a]'
                    }`}
                  >
                    {cat === 'All' ? t.catalog.allCategory : cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3-Column Product Grid */}
          {sources.length === 0 ? (
            <div className="bg-[#f5f5f5] border border-[#e5e5e5] py-16 px-6 text-center space-y-3">
              <p className="font-display-serif text-[26px] text-[#333232]">
                {t.catalog.emptyCatalogTitle}
              </p>
              <p className="text-[14px] text-[#636262] max-w-[520px] mx-auto">
                {t.catalog.emptyCatalogDesc}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('seller')}
                className="ss-btn-outline mt-2"
              >
                {isActiveSeller ? t.hero.openSellerStudio : t.catalog.purchaseSellerService}
              </button>
            </div>
          ) : filteredSources.length === 0 ? (
            <div className="bg-[#f5f5f5] border border-[#e5e5e5] py-16 px-6 text-center space-y-3">
              <p className="font-display-serif text-[26px] text-[#333232]">
                {t.catalog.noMatchesTitle}
              </p>
              <p className="text-[14px] text-[#636262]">{t.catalog.noMatchesDesc}</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                  setVerificationFilter('all');
                }}
                className="ss-btn-outline mt-2"
              >
                {t.catalog.resetFilters}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredSources.map((src, idx) => {
                const owned = hasEntitlement(src.id);
                const isOwnListing = Boolean(user && src.sellerId === user.uid);
                const effectivePrice = computeEffectivePriceSSC(src.priceKs, src.discountPercent);
                const isVerified = src.verificationStatus === 'verified';
                return (
                  <motion.article
                    key={src.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.28,
                      delay: Math.min(idx * 0.04, 0.24),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    whileHover={{ y: -4 }}
                    className="group flex flex-col justify-between bg-[#ffffff] border border-[#e5e5e5] hover:border-[#cccccc] transition-colors duration-200 hover:shadow-md"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => onSelectSource(src)}
                        className="w-full text-left cursor-pointer block"
                      >
                        <SourceVisualFrame source={src} aspectClass="aspect-[4/3]" />
                      </button>

                      <div className="p-6 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12px] tracking-[0.06em] uppercase text-[#636262] truncate">
                            {src.category}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] tracking-[0.04em] uppercase ${
                                isVerified ? 'text-[#3a3a3a] font-bold' : 'text-[#9f9f9f]'
                              }`}
                            >
                              {isVerified && <ShieldCheck className="w-3.5 h-3.5" />}
                              <span>
                                {isVerified ? t.catalog.verifiedLabel : t.catalog.unverifiedLabel}
                              </span>
                            </span>
                            {src.isNew && (
                              <span className="bg-[#afafaf] text-[#ffffff] rounded-[30px] px-2 py-0.5 text-[11px] leading-tight">
                                NEW
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectSource(src)}
                          className="text-left block w-full cursor-pointer"
                        >
                          <h3 className="text-[17px] font-bold text-[#3a3a3a] leading-[1.3] group-hover:underline">
                            {src.title}
                          </h3>
                        </button>

                        <p className="text-[14px] text-[#636262] line-clamp-2 leading-[1.5]">
                          {src.tagline}
                        </p>

                        <div className="text-[12px] text-[#636262] flex items-center gap-2 pt-1">
                          <span className="tabular-nums">v{src.version}</span>
                          <span aria-hidden="true">·</span>
                          <span>{src.licenseType}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {src.documentsCount} {t.catalog.docsSuffix}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="px-6 py-4 bg-[#f5f5f5] border-t border-[#e5e5e5] flex items-center justify-between gap-4">
                      <div>
                        <span className="text-[15px] font-bold text-[#333232] tabular-nums">
                          {formatSSC(effectivePrice)}
                        </span>
                        {src.discountPercent > 0 && (
                          <div className="flex items-center gap-1.5 text-[11px] tabular-nums">
                            <span className="text-[#9f9f9f] line-through">
                              {formatSSC(src.priceKs)}
                            </span>
                            <span className="text-[#3a3a3a] font-bold">-{src.discountPercent}%</span>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onSelectSource(src)}
                          className="text-[13px] text-[#3a3a3a] underline cursor-pointer"
                        >
                          {t.catalog.details}
                        </button>
                        {owned ? (
                          <button
                            type="button"
                            onClick={() => onNavigate('library')}
                            className="ss-btn-outline text-[12px] py-1.5 px-3"
                          >
                            {t.catalog.owned}
                          </button>
                        ) : isOwnListing ? (
                          <button
                            type="button"
                            onClick={() => onNavigate('seller')}
                            className="ss-btn-outline text-[12px] py-1.5 px-3"
                          >
                            {t.catalog.ownListing}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addToBag(src.id)}
                            className="ss-btn-outline text-[12px] py-1.5 px-3"
                          >
                            {t.catalog.addToBag}
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 3. Philosophy Dark Section (#333333) */}
      <section className="bg-[#333333] text-[#ffffff] py-16 lg:py-20">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-[1200px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center"
        >
          <div className="lg:col-span-5 space-y-3">
            <p className="text-[13px] tracking-[0.1em] uppercase text-[#afafaf]">
              {t.catalog.philosophyKicker}
            </p>
            <h2 className="font-display-serif text-[42px] font-normal leading-[1.0] tracking-[0.1em]">
              {t.catalog.philosophyTitle}
            </h2>
          </div>
          <div className="lg:col-span-7 space-y-5">
            <p className="text-[15px] leading-[1.7] text-[#dddddd]">
              {t.catalog.philosophyDesc}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('documents')}
              className="inline-flex items-center gap-2 text-[13px] text-[#ffffff] underline underline-offset-4 cursor-pointer"
            >
              <span>{t.catalog.inspectDocs}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      </section>

      {/* 4. Seller Service Light Band (#f5f5f5) */}
      <section className="bg-[#f5f5f5] py-16 lg:py-20 border-b border-[#e5e5e5]">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-[1200px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center"
        >
          <div className="lg:col-span-7 space-y-4">
            <p className="text-[13px] tracking-[0.1em] uppercase text-[#636262]">
              {t.catalog.marketplaceKicker}
            </p>
            <h2 className="font-display-serif text-[32px] font-normal leading-[1.2] text-[#333232]">
              {t.catalog.publishTitle}
            </h2>
            <p className="text-[15px] text-[#3a3a3a] leading-[1.6] max-w-[600px]">
              {t.catalog.publishDesc}
            </p>
          </div>
          <div className="lg:col-span-5 bg-[#ffffff] border border-[#dddddd] p-8 space-y-5">
            <div className="flex items-baseline justify-between border-b border-[#e5e5e5] pb-4">
              <span className="text-[13px] uppercase tracking-[0.08em] text-[#636262]">
                {t.catalog.sellerPassLabel}
              </span>
              <span className="text-[24px] font-bold text-[#333232] tabular-nums">
                {formatSSC(settings.sellerServicePriceKs)}
              </span>
            </div>
            <div className="text-[13px] text-[#636262] space-y-1.5">
              <p>· {t.catalog.feature1}</p>
              <p>
                · {t.catalog.feature2Prefix} · {settings.commissionPercent}%
              </p>
              <p>· {t.catalog.feature3}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('seller')}
              className="ss-btn-outline w-full"
            >
              {isActiveSeller ? t.catalog.goToStudio : t.catalog.purchaseSellerService}
            </button>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
