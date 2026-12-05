import { Bell, BellRing, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { computeEffectivePriceSSC, formatSSC } from '../lib/format';
import type { SourceProduct } from '../types';

interface NotificationPromptBannerProps {
  onOpenSource: (source: SourceProduct) => void;
}

export function NotificationPromptBanner({ onOpenSource }: NotificationPromptBannerProps) {
  const {
    notificationChoice,
    allowNotifications,
    denyNotifications,
    latestSourceAlert,
    dismissLatestSourceAlert,
    t,
  } = useStore();

  return (
    <>
      {/* First-visit Allow / Don't Allow Browser Notification Prompt */}
      <AnimatePresence>
        {notificationChoice === 'undecided' && (
          <motion.div
            key="noti-permission-prompt"
            initial={{ opacity: 0, x: 24, y: -6 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: 24, y: -6 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-label={t.notifications.promptTitle}
            className="fixed top-[84px] right-4 sm:right-6 z-40 w-[calc(100%-2rem)] max-w-[380px] bg-[#ffffff] border border-[#333333] shadow-lg p-5 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 bg-[#333333] text-[#ffffff] flex items-center justify-center shrink-0 rounded-[2px]">
                <Bell className="w-4 h-4" />
              </div>
              <div className="space-y-1 flex-1 min-w-0">
                <h3 className="text-[14px] font-bold text-[#3a3a3a] leading-snug">
                  {t.notifications.promptTitle}
                </h3>
                <p className="text-[12px] text-[#636262] leading-[1.5]">
                  {t.notifications.promptDesc}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={denyNotifications}
                className="px-4 py-2 text-[12px] font-bold border border-[#cccccc] rounded-[2px] bg-[#ffffff] text-[#636262] hover:border-[#333333] hover:text-[#3a3a3a] cursor-pointer transition-colors"
              >
                {t.notifications.dontAllowBtn}
              </button>
              <button
                type="button"
                onClick={() => void allowNotifications()}
                className="px-4 py-2 text-[12px] font-bold border border-[#333333] rounded-[2px] bg-[#333333] text-[#ffffff] hover:bg-[#1f1f1f] cursor-pointer transition-colors"
              >
                {t.notifications.allowBtn}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Real-time New Source Arrival Toast */}
      <AnimatePresence>
        {latestSourceAlert && (
          <motion.div
            key={`noti-toast-${latestSourceAlert.id}`}
            initial={{ opacity: 0, x: 24, y: 8 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            className={`fixed right-4 sm:right-6 z-40 w-[calc(100%-2rem)] max-w-[380px] bg-[#333333] text-[#ffffff] border border-[#333333] shadow-lg p-4 space-y-2.5 ${
              notificationChoice === 'undecided' ? 'top-[235px]' : 'top-[84px]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <BellRing className="w-4 h-4 text-[#ffffff] shrink-0 mt-0.5" />
                <div className="min-w-0 space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#afafaf]">
                    {t.notifications.newSourceToastPrefix}
                  </p>
                  <p className="text-[14px] font-bold text-[#ffffff] truncate">
                    {latestSourceAlert.title}
                  </p>
                  <p className="text-[12px] text-[#dddddd] tabular-nums">
                    {latestSourceAlert.category} ·{' '}
                    {formatSSC(
                      computeEffectivePriceSSC(
                        latestSourceAlert.priceKs,
                        latestSourceAlert.discountPercent
                      )
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={dismissLatestSourceAlert}
                className="p-1 text-[#afafaf] hover:text-[#ffffff] cursor-pointer"
                aria-label="Close alert"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  onOpenSource(latestSourceAlert);
                  dismissLatestSourceAlert();
                }}
                className="px-3.5 py-1.5 text-[12px] font-bold border border-[#ffffff] rounded-[2px] text-[#ffffff] hover:bg-[#ffffff] hover:text-[#333333] cursor-pointer transition-colors"
              >
                {t.notifications.viewSource}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
