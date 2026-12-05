import { useEffect, useState } from 'react';
import { Code2 } from 'lucide-react';
import { isSafePreviewImageUrl } from '../lib/security';
import type { SourceProduct } from '../types';

interface SourceVisualFrameProps {
  source: Pick<
    SourceProduct,
    'title' | 'category' | 'version' | 'previewImageUrl' | 'sourceFileName'
  >;
  aspectClass?: string;
}

export function SourceVisualFrame({
  source,
  aspectClass = 'aspect-[4/3]',
}: SourceVisualFrameProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [source.previewImageUrl]);

  const showImage = isSafePreviewImageUrl(source.previewImageUrl) && !imgFailed;

  if (showImage) {
    return (
      <div className={`w-full ${aspectClass} bg-[#f5f5f5] overflow-hidden`}>
        <img
          src={source.previewImageUrl}
          alt={source.title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  return (
    <div
      className={`w-full ${aspectClass} bg-[#f5f5f5] border border-[#e5e5e5] p-6 flex flex-col justify-between select-none`}
    >
      <div className="flex items-center justify-between text-[11px] tracking-[0.082em] text-[#636262] uppercase">
        <span>{source.category}</span>
        <span className="tabular-nums">v{source.version}</span>
      </div>
      <div className="my-auto flex flex-col items-start gap-2">
        <Code2 className="w-5 h-5 text-[#636262] stroke-[1.25]" />
        <p className="font-display-serif text-[24px] leading-[1.15] text-[#333232]">
          {source.title}
        </p>
      </div>
      <div className="flex items-center justify-between text-[11px] text-[#636262] border-t border-[#dddddd] pt-3">
        <span className="truncate max-w-[70%]">{source.sourceFileName}</span>
        <span className="tracking-[0.08em] uppercase text-[#9f9f9f]">No Preview</span>
      </div>
    </div>
  );
}
