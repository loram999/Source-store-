/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AdminView } from './components/AdminView';
import { BagDrawer } from './components/BagDrawer';
import { CatalogView } from './components/CatalogView';
import { ConfirmDialog } from './components/ConfirmDialog';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { DocumentsView } from './components/DocumentsView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { LibraryView } from './components/LibraryView';
import { Navbar } from './components/Navbar';
import { NotificationPromptBanner } from './components/NotificationPromptBanner';
import { SellerServiceView } from './components/SellerServiceView';
import { SourceDetailModal } from './components/SourceDetailModal';
import { WalletModal } from './components/WalletModal';
import { StoreProvider, useStore } from './context/StoreContext';
import type { AppView, SourceProduct } from './types';

function StoreShell() {
  const { notice, clearNotice, sources } = useStore();
  const [activeView, setActiveView] = useState<AppView>('catalog');
  const [selectedSource, setSelectedSource] = useState<SourceProduct | null>(null);

  useEffect(() => {
    const handleOpenSource = (e: Event) => {
      const custom = e as CustomEvent<{ sourceId?: string }>;
      const sourceId = custom.detail?.sourceId;
      if (!sourceId) return;
      const found = sources.find((s) => s.id === sourceId);
      if (found) {
        setSelectedSource(found);
      }
    };
    window.addEventListener('ss:open-source', handleOpenSource);
    return () => window.removeEventListener('ss:open-source', handleOpenSource);
  }, [sources]);

  const handleNavigate = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#ffffff] text-[#3a3a3a]">
        <Navbar
          activeView={activeView}
          onNavigate={handleNavigate}
          onSelectSource={(src) => setSelectedSource(src)}
        />

        <AnimatePresence initial={false}>
          {notice && (
            <motion.div
              key={notice.text}
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              role="status"
              className={`border-b border-[#dddddd] px-6 py-3 text-[13px] ${
                notice.type === 'error'
                  ? 'bg-[#333333] text-[#ffffff]'
                  : 'bg-[#f5f5f5] text-[#3a3a3a]'
              }`}
            >
              <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-4">
                <span>{notice.text}</span>
                <button
                  type="button"
                  onClick={clearNotice}
                  className="p-1 opacity-75 hover:opacity-100 cursor-pointer"
                  aria-label="Dismiss notification"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeView === 'catalog' && (
                <CatalogView
                  onSelectSource={(src) => setSelectedSource(src)}
                  onNavigate={handleNavigate}
                />
              )}
              {activeView === 'documents' && <DocumentsView />}
              {activeView === 'seller' && <SellerServiceView />}
              {activeView === 'library' && (
                <LibraryView onSelectSource={(src) => setSelectedSource(src)} />
              )}
              {activeView === 'admin' && <AdminView />}
            </motion.div>
          </AnimatePresence>
        </main>

        <Footer onNavigate={handleNavigate} />

        <AnimatePresence>
          {selectedSource && (
            <SourceDetailModal
              key={selectedSource.id}
              source={selectedSource}
              onClose={() => setSelectedSource(null)}
              onOpenLibrary={() => handleNavigate('library')}
            />
          )}
        </AnimatePresence>

        <BagDrawer onSuccess={() => handleNavigate('library')} />
        <WalletModal />
        <NotificationPromptBanner onOpenSource={(src) => setSelectedSource(src)} />
        <CookieConsentBanner />
        <ConfirmDialog />
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <StoreShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}
