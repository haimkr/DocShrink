import React from 'react';
import { AlertTriangle, Scissors, ArrowRight, Zap, CheckCircle2 } from 'lucide-react';
import { calculateTargetSizeSplitRanges, formatBytes } from '../utils/pdfEngine';

interface SplitAdvisorBannerProps {
  currentSize: number;
  targetSizeMB: number;
  pageCount: number;
  onAutoSplit: () => void;
  onOpenSplitter: () => void;
  isCompressedState?: boolean;
}

export const SplitAdvisorBanner: React.FC<SplitAdvisorBannerProps> = ({
  currentSize,
  targetSizeMB,
  pageCount,
  onAutoSplit,
  onOpenSplitter,
  isCompressedState = false,
}) => {
  const targetBytes = targetSizeMB * 1024 * 1024;
  const isOverLimit = currentSize > targetBytes;

  if (!isOverLimit) {
    return (
      <div className="border border-emerald-500/30 bg-emerald-950/20 rounded-xl p-4 flex items-center justify-between gap-4 text-emerald-300">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <div className="text-sm">
            <span className="font-semibold text-emerald-200">
              Within Target Budget:
            </span>{' '}
            Current size ({formatBytes(currentSize)}) is safely under your {targetSizeMB} MB limit. Perfectly sized for email attachments and team chat.
          </div>
        </div>
        <button
          onClick={onOpenSplitter}
          className="text-xs font-medium text-emerald-300 hover:text-emerald-100 underline whitespace-nowrap shrink-0"
        >
          Split anyway?
        </button>
      </div>
    );
  }

  // Calculate safe pages and estimated parts according to the document itself
  const avgBytesPerPage = Math.round(currentSize / Math.max(1, pageCount));
  // The same calculation the split itself uses, so the suggestion always matches the result
  const ranges = calculateTargetSizeSplitRanges(pageCount, currentSize, targetSizeMB);
  const safePagesPerPart = ranges[0].endPage;
  const estimatedParts = ranges.length;

  return (
    <div className="border border-amber-500/40 bg-gradient-to-r from-amber-950/30 via-slate-900 to-amber-950/20 rounded-xl p-5 shadow-lg relative overflow-hidden">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-bold text-base text-amber-200">
                {isCompressedState ? 'Output Still Exceeds 4.5 MB Safe Target' : 'Document Exceeds 4.5 MB Safe Target'}
              </span>
              <span className="text-xs font-mono tabular-nums text-amber-400/90 font-semibold px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                {formatBytes(currentSize)} &gt; {targetSizeMB} MB
              </span>
            </div>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              {isCompressedState
                ? `Despite compression, this ${pageCount}-page file remains above your ${targetSizeMB} MB target. Further aggressive compression may blur equations and handwritten notes.`
                : `At ${formatBytes(currentSize)}, this ${pageCount}-page PDF exceeds the safe ${targetSizeMB} MB limit for Classroom and Gmail.`}
              {pageCount > 1 && (
              <span className="text-amber-300 font-semibold block mt-1">
                💡 Document Safe Calculation: Averaging {formatBytes(avgBytesPerPage)}/page. Splitting into {estimatedParts} parts of up to {safePagesPerPart} pages keeps each part around or below {targetSizeMB} MB at the original quality.
              </span>
              )}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        {pageCount > 1 && (
        <div className="flex flex-wrap items-center justify-end gap-3 lg:shrink-0 self-end lg:self-center">
          <button
            onClick={onOpenSplitter}
            className="px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5"
          >
            <Scissors className="w-3.5 h-3.5 text-slate-400" />
            <span>Customize Split</span>
          </button>

          <button
            onClick={onAutoSplit}
            className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-all shadow-md shadow-amber-500/20 whitespace-nowrap flex items-center gap-2"
          >
            <Zap className="w-3.5 h-3.5 fill-current" />
            <span>Auto-Split into {estimatedParts} Parts (≤ {targetSizeMB} MB)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        )}
      </div>
    </div>
  );
};
