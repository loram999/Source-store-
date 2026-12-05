import { useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { downloadTextFile } from '../lib/format';

export function DocumentsView() {
  const { storeDocuments, t } = useStore();
  const [selectedId, setSelectedId] = useState<string>(storeDocuments[0]?.id || '');

  const activeDoc =
    storeDocuments.find((d) => d.id === selectedId) || storeDocuments[0] || null;

  return (
    <div className="bg-[#ffffff] min-h-[75vh]">
      <section className="bg-[#333333] text-[#ffffff] py-14">
        <div className="max-w-[1200px] mx-auto px-6 space-y-3">
          <p className="text-[12px] tracking-[0.12em] uppercase text-[#afafaf]">
            {t.documents.kicker}
          </p>
          <h1 className="font-display-serif text-[40px] leading-[1.1] tracking-[0.06em]">
            {t.documents.title}
          </h1>
          <p className="text-[15px] text-[#dddddd] max-w-[640px]">
            {t.documents.subtitle}
          </p>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-6 py-12">
        {storeDocuments.length === 0 ? (
          <div className="bg-[#f5f5f5] border border-[#e5e5e5] p-12 text-center">
            <p className="text-[15px] text-[#636262]">{t.documents.empty}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-4 space-y-3">
              {storeDocuments.map((docItem) => {
                const isSelected = activeDoc?.id === docItem.id;
                return (
                  <button
                    key={docItem.id}
                    type="button"
                    onClick={() => setSelectedId(docItem.id)}
                    className={`w-full text-left p-5 border cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#333333] text-[#ffffff] border-[#333333]'
                        : 'bg-[#f5f5f5] text-[#3a3a3a] border-[#e5e5e5] hover:border-[#3a3a3a]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.08em] opacity-75 mb-1.5">
                      <span>{docItem.docType.replace('-', ' ')}</span>
                      <span className="tabular-nums">v{docItem.version}</span>
                    </div>
                    <h2 className="text-[15px] font-bold leading-snug">{docItem.title}</h2>
                    <p className="text-[13px] opacity-80 mt-1.5 line-clamp-2">
                      {docItem.summary}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8">
              <AnimatePresence mode="wait">
                {activeDoc && (
                  <motion.article
                    key={activeDoc.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="border border-[#dddddd] bg-[#ffffff] p-8 space-y-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e5e5e5] pb-6">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 text-[12px] text-[#636262] uppercase tracking-[0.08em]">
                          <FileText className="w-3.5 h-3.5" />
                          <span>{activeDoc.docType.replace('-', ' ')}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {t.documents.version} {activeDoc.version}
                          </span>
                        </div>
                        <h2 className="font-display-serif text-[32px] leading-tight text-[#333232]">
                          {activeDoc.title}
                        </h2>
                        <p className="text-[14px] text-[#636262]">{activeDoc.summary}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          downloadTextFile(
                            activeDoc.contentMarkdown,
                            `${activeDoc.id}-v${activeDoc.version}.md`
                          )
                        }
                        className="ss-btn-outline shrink-0"
                      >
                        <Download className="w-4 h-4" />
                        <span>{t.documents.downloadMd}</span>
                      </button>
                    </div>

                    <pre className="whitespace-pre-wrap font-ui-sans text-[15px] leading-[1.7] text-[#3a3a3a]">
                      {activeDoc.contentMarkdown}
                    </pre>
                  </motion.article>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
