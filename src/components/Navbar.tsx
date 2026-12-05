import { useEffect, useRef, useState } from 'react';
import { Bell, Coins, Globe, Menu, ShoppingBag, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { formatSSC } from '../lib/format';
import { LANGUAGE_OPTIONS, type LanguageCode } from '../lib/i18n';
import { BrandLogo } from './BrandLogo';
import { GoogleGIcon } from './GoogleGIcon';
import type { AppView, SourceProduct } from '../types';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onSelectSource: (source: SourceProduct) => void;
}

export function Navbar({ activeView, onNavigate, onSelectSource }: NavbarProps) {
  const {
    user,
    coinBalanceSSC,
    isAdmin,
    bagIds,
    sources,
    setIsBagOpen,
    setIsWalletOpen,
    signInWithGoogle,
    logout,
    language,
    setLanguage,
    notificationChoice,
    allowNotifications,
    sourceNotifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    requestConfirm,
    t,
  } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notiOpen, setNotiOpen] = useState(false);
  const notiContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!notiOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (notiContainerRef.current && !notiContainerRef.current.contains(e.target as Node)) {
        setNotiOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [notiOpen]);

  const navItems: { id: AppView; label: string }[] = [
    { id: 'catalog', label: t.nav.catalog },
    { id: 'documents', label: t.nav.documents },
    { id: 'seller', label: t.nav.sellerService },
    { id: 'library', label: t.nav.library },
    ...(isAdmin ? [{ id: 'admin' as AppView, label: t.nav.admin }] : []),
  ];

  const handleSelect = (view: AppView) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  const handleLogoutClick = async () => {
    const confirmed = await requestConfirm({
      title: t.nav.signOut,
      message: 'Are you sure you want to sign out of your Source Store account?',
      details: user?.email ? [{ label: 'Google Account', value: user.email }] : undefined,
      confirmLabel: t.nav.signOut,
    });
    if (!confirmed) return;
    setMobileOpen(false);
    await logout();
  };

  return (
    <header className="sticky top-0 z-40 bg-[#ffffff] border-b border-[#dddddd]">
      <div className="max-w-[1200px] mx-auto px-6 h-[72px] flex items-center justify-between gap-6">
        {/* Zone 1: Architectural SS Logo */}
        <button
          type="button"
          onClick={() => handleSelect('catalog')}
          className="whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Source Store Home"
        >
          <BrandLogo variant="light" size="md" />
        </button>

        {/* Zone 2: Single-line Navigation Links */}
        <nav className="hidden lg:flex items-center gap-6" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative text-[14px] leading-none tracking-[0.06em] whitespace-nowrap shrink-0 cursor-pointer pb-1.5 transition-colors ${
                  isActive
                    ? 'text-[#3a3a3a] font-bold'
                    : 'text-[#636262] hover:text-[#3a3a3a]'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="ss-nav-underline"
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#3a3a3a]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: SSC Wallet + Language + Bag + Auth */}
        <div className="hidden lg:flex items-center gap-3.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsWalletOpen(true)}
            className="inline-flex items-center gap-1.5 border border-[#cccccc] rounded-[2px] px-2.5 py-1.5 bg-[#f5f5f5] hover:border-[#333333] text-[12px] font-bold text-[#3a3a3a] whitespace-nowrap shrink-0 cursor-pointer tabular-nums transition-colors"
            title="Open SSC Coin Wallet & Top-Up"
          >
            <Coins className="w-3.5 h-3.5 text-[#3a3a3a] stroke-[1.75]" />
            <span>
              {user ? `${coinBalanceSSC.toLocaleString('en-US')} ${t.nav.wallet}` : `0 ${t.nav.wallet}`}
            </span>
          </button>

          <label className="inline-flex items-center gap-1.5 border border-[#dddddd] rounded-[2px] px-2 py-1.5 bg-[#ffffff] text-[12px] text-[#3a3a3a] shrink-0">
            <Globe className="w-3.5 h-3.5 text-[#636262]" />
            <span className="sr-only">{t.nav.language}</span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              aria-label={t.nav.language}
              className="bg-transparent text-[12px] font-bold text-[#3a3a3a] focus:outline-none cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.shortLabel}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => setNotiOpen((prev) => !prev)}
            className="relative inline-flex items-center justify-center p-2 border border-[#dddddd] rounded-[2px] bg-[#ffffff] text-[#3a3a3a] hover:border-[#333333] cursor-pointer transition-colors shrink-0"
            aria-label={t.notifications.bellTitle}
            title={t.notifications.bellTitle}
          >
            <Bell className="w-4 h-4 stroke-[1.75]" />
            {unreadNotificationCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 bg-[#333333] text-[#ffffff] text-[10px] font-bold flex items-center justify-center rounded-[2px] tabular-nums">
                {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsBagOpen(true)}
            className="inline-flex items-center gap-1.5 text-[13px] font-normal text-[#3a3a3a] hover:underline whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            <ShoppingBag className="w-4 h-4 stroke-[1.5]" />
            <span>
              {t.nav.bag} ({bagIds.length})
            </span>
          </button>

          {user ? (
            <button
              type="button"
              onClick={() => void handleLogoutClick()}
              className="ss-btn-outline"
              title={user.email || 'Signed in with Google'}
            >
              {t.nav.signOut}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="ss-btn-outline"
            >
              <GoogleGIcon />
              <span>{t.nav.signIn}</span>
            </button>
          )}
        </div>

        {/* Mobile Actions */}
        <div className="flex lg:hidden items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsWalletOpen(true)}
            className="inline-flex items-center gap-1 border border-[#cccccc] rounded-[2px] px-2 py-1 bg-[#f5f5f5] text-[12px] font-bold text-[#3a3a3a] tabular-nums"
            aria-label="Open SSC Wallet"
          >
            <Coins className="w-3.5 h-3.5" />
            <span>{user ? coinBalanceSSC.toLocaleString('en-US') : '0'}</span>
          </button>
          <button
            type="button"
            onClick={() => setNotiOpen((prev) => !prev)}
            className="relative p-1.5 text-[#3a3a3a]"
            aria-label={t.notifications.bellTitle}
          >
            <Bell className="w-4 h-4 stroke-[1.75]" />
            {unreadNotificationCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 bg-[#333333] text-[#ffffff] text-[9px] font-bold flex items-center justify-center rounded-[2px] tabular-nums">
                {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setIsBagOpen(true)}
            className="inline-flex items-center gap-1.5 text-[13px] text-[#3a3a3a] whitespace-nowrap tabular-nums"
            aria-label="Open Bag"
          >
            <ShoppingBag className="w-4 h-4 stroke-[1.5]" />
            <span>{bagIds.length}</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="p-2 text-[#3a3a3a]"
            aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Notifications Dropdown Feed */}
      <AnimatePresence>
        {notiOpen && (
          <motion.div
            key="navbar-notifications"
            ref={notiContainerRef}
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-4 sm:right-6 top-[72px] z-50 w-[calc(100%-2rem)] max-w-[380px] bg-[#ffffff] border border-[#cccccc] shadow-xl origin-top-right"
          >
          <div className="px-4 py-3 border-b border-[#e5e5e5] flex items-center justify-between gap-2 bg-[#f5f5f5]">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#3a3a3a]" />
              <span className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#3a3a3a]">
                {t.notifications.bellTitle}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 border border-[#cccccc] bg-[#ffffff] text-[#636262] rounded-[2px]">
                {notificationChoice === 'allowed'
                  ? t.notifications.statusAllowed
                  : t.notifications.statusDenied}
              </span>
            </div>
            {unreadNotificationCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="text-[11px] font-bold text-[#3a3a3a] underline cursor-pointer"
              >
                {t.notifications.markAllRead}
              </button>
            )}
          </div>

          {notificationChoice !== 'allowed' && (
            <div className="px-4 py-3 border-b border-[#e5e5e5] bg-[#ffffff] flex items-center justify-between gap-3">
              <span className="text-[12px] text-[#636262]">{t.notifications.promptTitle}</span>
              <button
                type="button"
                onClick={() => void allowNotifications()}
                className="px-3 py-1.5 text-[11px] font-bold border border-[#333333] bg-[#333333] text-[#ffffff] rounded-[2px] cursor-pointer shrink-0"
              >
                {t.notifications.enableNow}
              </button>
            </div>
          )}

          <div className="max-h-[320px] overflow-y-auto divide-y divide-[#eeeeee]">
            {sourceNotifications.length === 0 ? (
              <div className="p-6 text-center space-y-1">
                <p className="text-[13px] font-bold text-[#3a3a3a]">{t.notifications.emptyTitle}</p>
                <p className="text-[12px] text-[#636262]">{t.notifications.emptyDesc}</p>
              </div>
            ) : (
              sourceNotifications.map((item) => {
                const matchedSource = sources.find((s) => s.id === item.sourceId);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      markNotificationRead(item.id);
                      if (matchedSource) {
                        onSelectSource(matchedSource);
                        setNotiOpen(false);
                      }
                    }}
                    className={`w-full text-left px-4 py-3 hover:bg-[#f5f5f5] transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                      item.read ? 'bg-[#ffffff]' : 'bg-[#f8f8f8]'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        {!item.read && (
                          <span className="w-2 h-2 bg-[#333333] rounded-[1px] shrink-0" />
                        )}
                        <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#636262]">
                          {t.notifications.newSourceBadge} · {item.category}
                        </span>
                      </div>
                      <p className="text-[13px] font-bold text-[#3a3a3a] truncate">{item.title}</p>
                      <p className="text-[11px] text-[#636262] tabular-nums">
                        {formatSSC(item.effectivePriceSSC)} · {item.sellerName}
                      </p>
                    </div>
                    <span className="text-[11px] font-bold text-[#3a3a3a] underline shrink-0 mt-0.5">
                      {t.notifications.viewSource}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="navbar-mobile-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="lg:hidden border-t border-[#dddddd] bg-[#ffffff] px-6 py-5 space-y-4"
          >
          <div className="flex flex-col space-y-3">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`text-left py-2 text-[15px] tracking-[0.06em] ${
                  activeView === item.id ? 'font-bold text-[#3a3a3a]' : 'text-[#636262]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="pt-3 border-t border-[#dddddd] space-y-3">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setIsWalletOpen(true);
              }}
              className="w-full flex items-center justify-between border border-[#dddddd] bg-[#f5f5f5] px-3 py-2 text-[13px] font-bold text-[#3a3a3a]"
            >
              <span className="inline-flex items-center gap-2">
                <Coins className="w-4 h-4" />
                {t.wallet.title}
              </span>
              <span className="tabular-nums">
                {user ? `${coinBalanceSSC.toLocaleString('en-US')} SSC` : '0 SSC'}
              </span>
            </button>

            <div className="flex items-center justify-between gap-4">
              <span className="text-[12px] uppercase tracking-[0.08em] text-[#636262]">
                {t.nav.language}
              </span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="border border-[#cccccc] rounded-[2px] px-2.5 py-1.5 text-[13px] bg-[#ffffff] text-[#3a3a3a]"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {user ? (
              <div className="flex items-center justify-between gap-4">
                <span className="text-[13px] text-[#636262] truncate">{user.email}</span>
                <button type="button" onClick={() => void handleLogoutClick()} className="ss-btn-outline">
                  {t.nav.signOut}
                </button>
              </div>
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
          </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
