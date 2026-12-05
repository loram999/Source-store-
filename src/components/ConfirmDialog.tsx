import { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext';

export function ConfirmDialog() {
  const { confirmState, resolveConfirm, t } = useStore();

  useEffect(() => {
    if (!confirmState) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        resolveConfirm(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmState, resolveConfirm]);

  const isDanger = confirmState?.tone === 'danger';

  return (
    <AnimatePresence>
      {confirmState && (
        <motion.div
          key="confirm-dialog-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          onClick={() => resolveConfirm(false)}
          className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="ss-confirm-title"
          aria-describedby="ss-confirm-message"
        >
          <motion.div
            key="confirm-dialog-panel"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] bg-[#ffffff] border border-[#333333] rounded-[2px] shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-[#e5e5e5] bg-[#f5f5f5] flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div
                  className={`w-8 h-8 flex items-center justify-center rounded-[2px] shrink-0 mt-0.5 ${
                    isDanger
                      ? 'bg-[#8b1e1e] text-[#ffffff]'
                      : 'bg-[#333333] text-[#ffffff]'
                  }`}
                >
                  {isDanger ? (
                    <AlertTriangle className="w-4 h-4" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#636262]">
                    {t.confirm.actionCheckLabel}
                  </p>
                  <h2
                    id="ss-confirm-title"
                    className="font-display-serif text-[22px] leading-tight text-[#333232]"
                  >
                    {confirmState.title || t.confirm.defaultTitle}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => resolveConfirm(false)}
                className="p-1 text-[#636262] hover:text-[#3a3a3a] cursor-pointer"
                aria-label={t.confirm.cancelBtn}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p
                id="ss-confirm-message"
                className="text-[14px] text-[#3a3a3a] leading-[1.6]"
              >
                {confirmState.message}
              </p>

              {confirmState.details && confirmState.details.length > 0 && (
                <div className="bg-[#f5f5f5] border border-[#dddddd] divide-y divide-[#e5e5e5]">
                  {confirmState.details.map((item, idx) => (
                    <div
                      key={`${item.label}-${idx}`}
                      className="px-3.5 py-2.5 flex items-baseline justify-between gap-4 text-[12px]"
                    >
                      <span className="text-[#636262] shrink-0">{item.label}</span>
                      <span className="font-bold text-[#3a3a3a] text-right tabular-nums break-all">
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-[#e5e5e5] bg-[#f5f5f5] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => resolveConfirm(false)}
                className="px-4 py-2 text-[12px] font-bold border border-[#cccccc] rounded-[2px] bg-[#ffffff] text-[#3a3a3a] hover:border-[#333333] cursor-pointer transition-all active:scale-[0.98]"
              >
                {confirmState.cancelLabel || t.confirm.cancelBtn}
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => resolveConfirm(true)}
                className={`px-4 py-2 text-[12px] font-bold border rounded-[2px] text-[#ffffff] cursor-pointer transition-all active:scale-[0.98] ${
                  isDanger
                    ? 'border-[#8b1e1e] bg-[#8b1e1e] hover:bg-[#6e1515]'
                    : 'border-[#333333] bg-[#333333] hover:bg-[#1f1f1f]'
                }`}
              >
                {confirmState.confirmLabel ||
                  (isDanger ? t.confirm.dangerConfirmBtn : t.confirm.confirmBtn)}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
