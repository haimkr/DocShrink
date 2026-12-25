import React, { useState, useMemo } from 'react';
import {
  X,
  Scissors,
  Download,
  Archive,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Layers,
  ChevronRight,
} from 'lucide-react';
import type { PDFDocumentInfo, SplitMode, SplitPart } from '../types/pdf';
import {
  formatBytes,
  calculateTargetSizeSplitRanges,
  splitPdfDocument,
  createZipFromParts,
  downloadMultiplePdfsDirectly,
} from '../utils/pdfEngine';

import { useDialog } from '../utils/useDialog';
interface SplitManagerModalProps {
  document: PDFDocumentInfo;
  targetSizeMB: number;
  isOpen: boolean;
  onClose: () => void;
}

export const SplitManagerModal: React.FC<SplitManagerModalProps> = ({
  document: doc,
  targetSizeMB,
  isOpen,
  onClose,
}) => {
  const dialogRef = useDialog<HTMLDivElement>(isOpen, onClose);
  const [splitMode, setSplitMode] = useState<SplitMode>('size-limit');
  const [everyN, setEveryN] = useState<number>(Math.max(1, Math.min(5, Math.ceil(doc.pageCount / 2))));
  const [customRangeText, setCustomRangeText] = useState<string>('1-4, 5-' + doc.pageCount);
  const [isSplitting, setIsSplitting] = useState(false);
  const [splitProgress, setSplitProgress] = useState(0);
  const [splitProgressLabel, setSplitProgressLabel] = useState('');
  const [generatedParts, setGeneratedParts] = useState<SplitPart[] | null>(null);
  const [isZipping, setIsZipping] = useState(false);
  const [isDownloadingDirect, setIsDownloadingDirect] = useState(false);

  // Compute calculated split ranges based on current mode
  const computedRanges = useMemo(() => {
    const totalPages = doc.pageCount;
    const avgPageBytes = doc.fileSize / totalPages;

    if (splitMode === 'size-limit') {
      return calculateTargetSizeSplitRanges(totalPages, doc.fileSize, targetSizeMB);
    }

    if (splitMode === 'every-n') {
      const n = Math.max(1, everyN);
      const ranges: { startPage: number; endPage: number; estimatedBytes: number }[] = [];
      let current = 1;
      while (current <= totalPages) {
        const end = Math.min(totalPages, current + n - 1);
        ranges.push({
          startPage: current,
          endPage: end,
          estimatedBytes: Math.round((end - current + 1) * avgPageBytes),
        });
        current = end + 1;
      }
      return ranges;
    }

    if (splitMode === 'single-pages') {
      const ranges: { startPage: number; endPage: number; estimatedBytes: number }[] = [];
      for (let p = 1; p <= totalPages; p++) {
        ranges.push({
          startPage: p,
          endPage: p,
          estimatedBytes: Math.round(avgPageBytes),
        });
      }
      return ranges;
    }

    if (splitMode === 'custom-range') {
      // Parse custom ranges (e.g. "1-3, 4-7, 8-10")
      const chunks = customRangeText.split(',').map(s => s.trim()).filter(Boolean);
      const ranges: { startPage: number; endPage: number; estimatedBytes: number }[] = [];

      for (const chunk of chunks) {
        const parts = chunk.split('-').map(s => parseInt(s.trim(), 10));
        if (parts.length === 1 && !isNaN(parts[0])) {
          const p = Math.max(1, Math.min(totalPages, parts[0]));
          ranges.push({
            startPage: p,
            endPage: p,
            estimatedBytes: Math.round(avgPageBytes),
          });
        } else if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
          const start = Math.max(1, Math.min(totalPages, parts[0]));
          const end = Math.max(start, Math.min(totalPages, parts[1]));
          ranges.push({
            startPage: start,
            endPage: end,
            estimatedBytes: Math.round((end - start + 1) * avgPageBytes),
          });
        }
      }

      if (ranges.length === 0) {
        return [{ startPage: 1, endPage: totalPages, estimatedBytes: doc.fileSize }];
      }
      return ranges;
    }

    return [{ startPage: 1, endPage: totalPages, estimatedBytes: doc.fileSize }];
  }, [splitMode, everyN, customRangeText, doc.pageCount, doc.fileSize, targetSizeMB]);

  if (!isOpen) return null;

  const handleExecuteSplit = async () => {
    try {
      setIsSplitting(true);
      setSplitProgress(0);
      setSplitProgressLabel('Initializing PDF splitting engine...');

      const parts = await splitPdfDocument(
        doc.rawBytes,
        doc.fileName,
        computedRanges,
        (prog, label) => {
          setSplitProgress(prog);
          setSplitProgressLabel(label);
        }
      );

      setGeneratedParts(parts);
    } catch (err) {
      console.error('Split failed:', err);
    } finally {
      setIsSplitting(false);
    }
  };

  const handleDownloadZip = async () => {
    if (!generatedParts) return;
    try {
      setIsZipping(true);
      const zipBlob = await createZipFromParts(
        generatedParts,
        `${doc.fileName.replace(/\.pdf$/i, '')}_split_parts.zip`
      );
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${doc.fileName.replace(/\.pdf$/i, '')}_split_parts.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to create ZIP', err);
    } finally {
      setIsZipping(false);
    }
  };

  const handleDownloadDirectFiles = async () => {
    if (!generatedParts) return;
    try {
      setIsDownloadingDirect(true);
      await downloadMultiplePdfsDirectly(generatedParts, 350);
    } finally {
      setIsDownloadingDirect(false);
    }
  };

  const targetBytes = targetSizeMB * 1024 * 1024;

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Smart Page Splitter"
      className="outline-none fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col my-8 max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 shrink-0 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <Scissors className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Smart Page Splitter</h2>
              <p className="text-xs text-slate-400">
                Divide {doc.fileName} ({formatBytes(doc.fileSize)}, {doc.pageCount} pages) into lightweight parts
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Recommendation Banner */}
          {doc.fileSize > targetBytes && (
            <div className="border border-amber-500/30 bg-amber-950/20 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-300">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-amber-200">
                  Target-Aware Page Distribution:
                </span>{' '}
                Because your original file is {formatBytes(doc.fileSize)}, splitting into {computedRanges.length} parts ensures every output file remains strictly under your {targetSizeMB} MB target ceiling.
              </div>
            </div>
          )}

          {/* Mode Selector Tabs */}
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-2">
              Split Strategy
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => {
                  setSplitMode('size-limit');
                  setGeneratedParts(null);
                }}
                className={`p-3 rounded-lg border text-left transition-all ${
                  splitMode === 'size-limit'
                    ? 'border-blue-500 bg-blue-950/30 text-white'
                    : 'border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <div className="font-semibold text-xs text-slate-200 mb-0.5">
                  Auto ≤ {targetSizeMB} MB
                </div>
                <div className="text-[11px] text-slate-400">Guarantees under {targetSizeMB} MB limit</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSplitMode('every-n');
                  setGeneratedParts(null);
                }}
                className={`p-3 rounded-lg border text-left transition-all ${
                  splitMode === 'every-n'
                    ? 'border-blue-500 bg-blue-950/30 text-white'
                    : 'border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <div className="font-semibold text-xs text-slate-200 mb-0.5">
                  Fixed Interval
                </div>
                <div className="text-[11px] text-slate-400">Split every N pages</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSplitMode('custom-range');
                  setGeneratedParts(null);
                }}
                className={`p-3 rounded-lg border text-left transition-all ${
                  splitMode === 'custom-range'
                    ? 'border-blue-500 bg-blue-950/30 text-white'
                    : 'border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <div className="font-semibold text-xs text-slate-200 mb-0.5">
                  Custom Ranges
                </div>
                <div className="text-[11px] text-slate-400">Define manual ranges</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSplitMode('single-pages');
                  setGeneratedParts(null);
                }}
                className={`p-3 rounded-lg border text-left transition-all ${
                  splitMode === 'single-pages'
                    ? 'border-blue-500 bg-blue-950/30 text-white'
                    : 'border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <div className="font-semibold text-xs text-slate-200 mb-0.5">
                  Extract All
                </div>
                <div className="text-[11px] text-slate-400">1 separate PDF per page</div>
              </button>
            </div>
          </div>

          {/* Mode Controls */}
          {splitMode === 'every-n' && (
            <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl flex items-center gap-3 text-xs">
              <span className="text-slate-300 font-medium">Split document every</span>
              <input
                aria-label="Pages in each part"
                type="number"
                min="1"
                max={doc.pageCount}
                value={everyN}
                onChange={(e) => {
                  setEveryN(parseInt(e.target.value, 10) || 1);
                  setGeneratedParts(null);
                }}
                className="w-16 bg-slate-900 border border-slate-700 text-slate-200 px-2 py-1 rounded text-center font-mono"
              />
              <span className="text-slate-300">pages (will produce {computedRanges.length} parts)</span>
            </div>
          )}

          {splitMode === 'custom-range' && (
            <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between text-slate-300">
                <span className="font-medium">Specify page ranges (comma-separated):</span>
                <span className="text-slate-400">Total pages: {doc.pageCount}</span>
              </div>
              <input
                aria-label="Page ranges"
                type="text"
                value={customRangeText}
                onChange={(e) => {
                  setCustomRangeText(e.target.value);
                  setGeneratedParts(null);
                }}
                placeholder="e.g. 1-3, 4-7, 8-10"
                className="w-full bg-slate-900 border border-slate-700 text-slate-200 px-3 py-1.5 rounded font-mono text-xs focus:outline-none focus:border-blue-500"
              />
              <p className="text-[11px] text-slate-400">
                Example: <code className="text-blue-400">1-4, 5-8, 9-{doc.pageCount}</code> creates 3 separate files.
              </p>
            </div>
          )}

          {/* Parts Breakdown Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-semibold text-slate-300">
                Planned Parts Breakdown ({computedRanges.length} parts)
              </span>
              <span>All sizes estimated from average page weight</span>
            </div>

            <div className="border border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-800/80 bg-slate-950/40">
              {computedRanges.map((range, idx) => {
                const isUnder = range.estimatedBytes <= targetBytes;
                return (
                  <div
                    key={idx}
                    className="p-3.5 flex items-center justify-between gap-4 text-xs hover:bg-slate-900/40 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-md bg-slate-800 text-slate-300 font-mono flex items-center justify-center text-xs font-semibold">
                        {idx + 1}
                      </span>
                      <div>
                        <span className="font-semibold text-slate-200">
                          Part {idx + 1}: Pages {range.startPage}–{range.endPage}
                        </span>
                        <div className="text-[11px] text-slate-400">
                          {range.endPage - range.startPage + 1} pages
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="font-mono tabular-nums text-slate-200 font-medium">
                          ~{formatBytes(range.estimatedBytes)}
                        </span>
                        <div className="text-[11px]">
                          {isUnder ? (
                            <span className="text-emerald-400 font-medium">Under {targetSizeMB} MB</span>
                          ) : (
                            <span className="text-amber-400 font-medium">May exceed target</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Splitting Progress Overlay */}
          {isSplitting && (
            <div className="p-4 bg-slate-950 border border-blue-500/30 rounded-xl space-y-2">
              <div className="flex justify-between text-xs text-slate-300">
                <span>{splitProgressLabel}</span>
                <span className="font-mono tabular-nums text-blue-400">{splitProgress}%</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-blue-500 h-1.5 rounded-full transition-all duration-150"
                  style={{ width: `${splitProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Generated Parts Download Cards */}
          {generatedParts && generatedParts.length > 0 && (
            <div className="p-5 bg-slate-950 border border-emerald-500/30 rounded-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <h4 className="text-sm font-bold text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    Split Complete! {generatedParts.length} Parts Generated
                  </h4>
                  <p className="text-xs text-slate-400">
                    Download parts individually as PDF files, or batch download directly without unzipping
                  </p>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isDownloadingDirect}
                    onClick={handleDownloadDirectFiles}
                    className="px-3.5 py-2 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shadow-md shadow-amber-400/20"
                    title="Downloads real .pdf files directly to your downloads folder"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isDownloadingDirect ? 'Downloading Files...' : 'Download All PDF Files (Direct)'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isZipping}
                    onClick={handleDownloadZip}
                    className="px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    <span>{isZipping ? 'Zipping...' : 'ZIP Package'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {generatedParts.map((part) => (
                  <div
                    key={part.partIndex}
                    className="p-3 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-200 truncate">
                        {part.name}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                        {formatBytes(part.estimatedBytes)} · {part.pageCount} pages
                      </div>
                    </div>

                    {part.downloadUrl && (
                      <a
                        href={part.downloadUrl}
                        download={part.name}
                        className="px-3 py-1.5 text-xs font-medium text-blue-400 hover:text-white bg-blue-950/50 hover:bg-blue-600 border border-blue-800/80 rounded-lg transition-colors flex items-center gap-1.5 shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/70 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors"
          >
            Close
          </button>

          {!generatedParts ? (
            <button
              type="button"
              disabled={isSplitting}
              onClick={handleExecuteSplit}
              className="px-5 py-2.5 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 rounded-lg transition-all flex items-center gap-2 shadow-md shadow-amber-500/20"
            >
              <Scissors className="w-4 h-4" />
              <span>{isSplitting ? 'Splitting Pages...' : `Execute Split (${computedRanges.length} Parts)`}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleDownloadZip}
              className="px-5 py-2.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors flex items-center gap-2 shadow-md shadow-emerald-500/20"
            >
              <Archive className="w-4 h-4" />
              <span>Download ZIP Package</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
