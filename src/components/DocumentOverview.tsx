import React, { useEffect, useState } from 'react';
import { FileText, Eye, ArrowUpDown, Trash2, CheckCircle, AlertTriangle } from 'lucide-react';
import type { PDFDocumentInfo } from '../types/pdf';
import { formatBytes, renderBatchThumbnails } from '../utils/pdfEngine';

interface DocumentOverviewProps {
  document: PDFDocumentInfo;
  onRemove: () => void;
  targetSizeMB: number;
}

export const DocumentOverview: React.FC<DocumentOverviewProps> = ({
  document,
  onRemove,
  targetSizeMB,
}) => {
  const [showAllThumbnails, setShowAllThumbnails] = useState(false);
  const targetBytes = targetSizeMB * 1024 * 1024;
  const isOverTarget = document.fileSize > targetBytes;
  const displayPages = showAllThumbnails ? document.pages : document.pages.slice(0, 8);

  const [thumbnails, setThumbnails] = useState<Record<number, string>>({});

  useEffect(() => {
    let isActive = true;
    const pageNumbers = (showAllThumbnails ? document.pages : document.pages.slice(0, 8)).map((p) => p.pageNumber);
    renderBatchThumbnails(document.rawBytes, pageNumbers, 200, (pageNumber, dataUrl) => {
      if (isActive) setThumbnails((prev) => ({ ...prev, [pageNumber]: dataUrl }));
    });
    return () => {
      isActive = false;
    };
  }, [document, showAllThumbnails]);

  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
      {/* File Meta Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white max-w-md truncate">
              {document.fileName}
            </h3>
            <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
              <span className="font-mono tabular-nums">{formatBytes(document.fileSize)}</span>
              <span>·</span>
              <span>{document.pageCount} pages</span>
              <span>·</span>
              {isOverTarget ? (
                <span className="text-amber-400 font-semibold flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  Exceeds {targetSizeMB} MB target
                </span>
              ) : (
                <span className="text-emerald-400 font-semibold flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" />
                  Within {targetSizeMB} MB target
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          onClick={onRemove}
          className="text-xs text-slate-400 hover:text-rose-400 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-800 hover:border-rose-900/60 hover:bg-rose-950/20 transition-all self-end sm:self-center"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Change Document</span>
        </button>
      </div>

      {/* Pages Preview Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="font-semibold text-slate-300">
            Page Previews ({document.pageCount} total)
          </span>
          {document.pages.length > 8 && (
            <button
              onClick={() => setShowAllThumbnails(!showAllThumbnails)}
              className="text-blue-400 hover:text-blue-300 transition-colors font-medium"
            >
              {showAllThumbnails ? 'Show first 8 pages' : `Show all ${document.pageCount} pages`}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
          {displayPages.map((page) => (
            <div
              key={page.pageNumber}
              className="group relative bg-slate-950 border border-slate-800/80 rounded-lg overflow-hidden flex flex-col hover:border-slate-700 transition-all shadow-sm"
            >
              {/* Thumbnail image */}
              <div className="aspect-[3/4] bg-slate-900 flex items-center justify-center overflow-hidden relative">
                {thumbnails[page.pageNumber] ? (
                  <img
                    src={thumbnails[page.pageNumber]}
                    alt={`Page ${page.pageNumber}`}
                    className="w-full h-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-600 text-xs gap-1">
                    <FileText className="w-5 h-5 text-slate-700" />
                    <span>Page {page.pageNumber}</span>
                  </div>
                )}
              </div>

              {/* Page Number Footer */}
              <div className="px-2 py-1 bg-slate-900/90 border-t border-slate-800 text-[11px] font-mono tabular-nums text-slate-400 flex items-center justify-between">
                <span>P.{page.pageNumber}</span>
                <span className="text-[10px] text-slate-600">
                  {Math.round(page.width)}x{Math.round(page.height)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
