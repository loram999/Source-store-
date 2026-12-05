import { useEffect, useState } from 'react';
import { Cookie, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext';

export function CookieConsentBanner() {
  const {
    cookieConsent,
    isCookieModalOpen,
    setIsCookieModalOpen,
    acceptAllCookies,
    rejectOptionalCookies,
    saveCustomCookies,
    t,
  } = useStore();

  const [prefEnabled, setPrefEnabled] = useState(cookieConsent?.preferences ?? true);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(cookieConsent?.analytics ?? true);

  useEffect(() => {
    if (isCookieModalOpen && cookieConsent) {
      setPrefEnabled(cookieConsent.preferences);
      setAnalyticsEnabled(cookieConsent.analytics);
    }
  }, [isCookieModalOpen, cookieConsent]);

  return (
    <>
      {/* Persistent First-Visit Cookie Access Banner */}
      <AnimatePresence>
        {cookieConsent === null && !isCookieModalOpen && (
          <motion.div
            key="cookie-consent-banner"
            initial={{ opacity: 0, y: 36 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 36 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            role="region"
            aria-label={t.cookies.bannerTitle}
            className="fixed bottom-0 inset-x-0 z-50 bg-[#ffffff] border-t-2 border-[#333333] shadow-2xl"
          >
          <div className="max-w-[1200px] mx-auto px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3 max-w-[720px]">
              <div className="w-8 h-8 bg-[#f5f5f5] border border-[#dddddd] flex items-center justify-center shrink-0 rounded-[2px] mt-0.5">
                <Cookie className="w-4 h-4 text-[#3a3a3a]" />
              </div>
              <div className="space-y-1">
                <p className="text-[13px] font-bold uppercase tracking-[0.06em] text-[#3a3a3a]">
                  {t.cookies.bannerTitle}
                </p>
                <p className="text-[12px] text-[#636262] leading-[1.5]">
                  {t.cookies.bannerDesc}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsCookieModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12px] font-bold border border-[#cccccc] rounded-[2px] bg-[#ffffff] text-[#3a3a3a] hover:border-[#333333] cursor-pointer transition-colors"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{t.cookies.customize}</span>
              </button>
              <button
                type="button"
                onClick={rejectOptionalCookies}
                className="px-4 py-2 text-[12px] font-bold border border-[#3a3a3a] rounded-[2px] bg-[#ffffff] text-[#3a3a3a] hover:bg-[#f5f5f5] cursor-pointer transition-colors"
              >
                {t.cookies.essentialOnly}
              </button>
              <button
                type="button"
                onClick={acceptAllCookies}
                className="px-4 py-2 text-[12px] font-bold border border-[#333333] rounded-[2px] bg-[#333333] text-[#ffffff] hover:bg-[#1f1f1f] cursor-pointer transition-colors"
              >
                {t.cookies.acceptAll}
              </button>
            </div>
          </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cookie Access Preferences Modal */}
      <AnimatePresence>
        {isCookieModalOpen && (
          <motion.div
            key="cookie-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={() => setIsCookieModalOpen(false)}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cookie-settings-title"
          >
            <motion.div
              key="cookie-modal-panel"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#ffffff] w-full max-w-[540px] border border-[#cccccc] shadow-xl"
            >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e5e5e5]">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#3a3a3a]" />
                <h2
                  id="cookie-settings-title"
                  className="font-display-serif text-[22px] text-[#333232]"
                >
                  {t.cookies.modalTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCookieModalOpen(false)}
                className="p-1.5 text-[#636262] hover:text-[#3a3a3a] cursor-pointer"
                aria-label={t.cookies.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <p className="text-[13px] text-[#636262] leading-[1.6]">{t.cookies.modalDesc}</p>

              <div className="space-y-3">
                {/* Essential Cookies (Always On) */}
                <div className="p-4 bg-[#f5f5f5] border border-[#e5e5e5] flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-[13px] font-bold text-[#3a3a3a]">
                      {t.cookies.essentialTitle}
                    </p>
                    <p className="text-[12px] text-[#636262] leading-[1.5]">
                      {t.cookies.essentialDesc}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.06em] px-2.5 py-1 bg-[#333333] text-[#ffffff] shrink-0 rounded-[2px]">
                    {t.cookies.essentialAlwaysOn}
                  </span>
                </div>

                {/* Preference Cookies */}
                <label className="p-4 bg-[#ffffff] border border-[#dddddd] flex items-start justify-between gap-4 cursor-pointer hover:border-[#333333] transition-colors">
                  <div className="space-y-1">
                    <p className="text-[13px] font-bold text-[#3a3a3a]">
                      {t.cookies.preferencesTitle}
                    </p>
                    <p className="text-[12px] text-[#636262] leading-[1.5]">
                      {t.cookies.preferencesDesc}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefEnabled}
                    onChange={(e) => setPrefEnabled(e.target.checked)}
                    className="w-4 h-4 mt-1 accent-[#333333] cursor-pointer shrink-0"
                  />
                </label>

                {/* Analytics & Discovery Cookies */}
                <label className="p-4 bg-[#ffffff] border border-[#dddddd] flex items-start justify-between gap-4 cursor-pointer hover:border-[#333333] transition-colors">
                  <div className="space-y-1">
                    <p className="text-[13px] font-bold text-[#3a3a3a]">
                      {t.cookies.analyticsTitle}
                    </p>
                    <p className="text-[12px] text-[#636262] leading-[1.5]">
                      {t.cookies.analyticsDesc}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={analyticsEnabled}
                    onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                    className="w-4 h-4 mt-1 accent-[#333333] cursor-pointer shrink-0"
                  />
                </label>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#e5e5e5] bg-[#f5f5f5] flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={rejectOptionalCookies}
                className="px-4 py-2 text-[12px] font-bold border border-[#cccccc] rounded-[2px] bg-[#ffffff] text-[#3a3a3a] hover:border-[#333333] cursor-pointer"
              >
                {t.cookies.essentialOnly}
              </button>
              <button
                type="button"
                onClick={() => saveCustomCookies(prefEnabled, analyticsEnabled)}
                className="px-4 py-2 text-[12px] font-bold border border-[#3a3a3a] rounded-[2px] bg-[#ffffff] text-[#3a3a3a] hover:bg-[#333333] hover:text-[#ffffff] cursor-pointer transition-colors"
              >
                {t.cookies.savePreferences}
              </button>
              <button
                type="button"
                onClick={acceptAllCookies}
                className="px-4 py-2 text-[12px] font-bold border border-[#333333] rounded-[2px] bg-[#333333] text-[#ffffff] hover:bg-[#1f1f1f] cursor-pointer"
              >
                {t.cookies.acceptAll}
              </button>
            </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
