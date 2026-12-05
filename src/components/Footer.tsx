import { Globe } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatKs } from '../lib/format';
import { LANGUAGE_OPTIONS, type LanguageCode } from '../lib/i18n';
import { BrandLogo } from './BrandLogo';
import type { AppView } from '../types';

interface FooterProps {
  onNavigate: (view: AppView) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const {
    settings,
    user,
    isAdmin,
    signInWithGoogle,
    language,
    setLanguage,
    setIsCookieModalOpen,
    t,
  } = useStore();

  return (
    <footer className="bg-[#333333] text-[#ffffff] pt-16 pb-12">
      <div className="max-w-[1200px] mx-auto px-6 space-y-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <BrandLogo variant="dark" size="md" />
            <p className="text-[13px] text-[#9f9f9f] leading-[1.6]">
              Source Store — {settings.storeTagline}. {t.footer.description}
            </p>
            <div className="pt-1 space-y-1.5">
              <label
                htmlFor="footer-language-select"
                className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.08em] text-[#afafaf]"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{t.footer.languageLabel}</span>
              </label>
              <select
                id="footer-language-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="w-full max-w-[220px] bg-[#2a2a2a] text-[#ffffff] border border-[#636262] rounded-[2px] px-3 py-2 text-[13px] cursor-pointer focus:outline-none focus:border-[#ffffff]"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-footer-condensed text-[17px] tracking-[0.48px] uppercase text-[#ffffff]">
              {t.footer.sourcesHeader}
            </h3>
            <ul className="space-y-2 text-[13px] text-[#9f9f9f]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog')}
                  className="hover:text-[#ffffff] cursor-pointer text-left"
                >
                  {t.footer.allPackages}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('library')}
                  className="hover:text-[#ffffff] cursor-pointer text-left"
                >
                  {t.footer.myLibrary}
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="font-footer-condensed text-[17px] tracking-[0.48px] uppercase text-[#ffffff]">
              {t.footer.documentsHeader}
            </h3>
            <ul className="space-y-2 text-[13px] text-[#9f9f9f]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('documents')}
                  className="hover:text-[#ffffff] cursor-pointer text-left"
                >
                  {t.footer.commercialLicenses}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('documents')}
                  className="hover:text-[#ffffff] cursor-pointer text-left"
                >
                  {t.footer.submissionStandards}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('documents')}
                  className="hover:text-[#ffffff] cursor-pointer text-left"
                >
                  {t.footer.buyerProtection}
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="font-footer-condensed text-[17px] tracking-[0.48px] uppercase text-[#ffffff]">
              {t.footer.sellerHeader}
            </h3>
            <ul className="space-y-2 text-[13px] text-[#9f9f9f]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('seller')}
                  className="hover:text-[#ffffff] cursor-pointer text-left"
                >
                  {t.footer.activatePass} ({formatKs(settings.sellerServicePriceKs)})
                </button>
              </li>
              {!user && (
                <li>
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="hover:text-[#ffffff] cursor-pointer text-left"
                  >
                    {t.footer.signInGoogle}
                  </button>
                </li>
              )}
              {isAdmin && (
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('admin')}
                    className="hover:text-[#ffffff] cursor-pointer text-left"
                  >
                    {t.footer.adminPanel}
                  </button>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="border-t border-[#4a4a4a] pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[11px] text-[#9f9f9f]">
          <p>
            © {new Date().getFullYear()} {t.footer.rights}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setIsCookieModalOpen(true)}
              className="text-[#dddddd] hover:text-[#ffffff] underline underline-offset-4 cursor-pointer"
            >
              {t.footer.cookieSettings}
            </button>
            <p>{t.footer.currencyAuth}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
