import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Download,
  CheckCircle2,
  FileText,
  Zap,
  Split,
  Eye,
  RefreshCw,
} from 'lucide-react';
import type { PDFDocumentInfo, CompressionResult } from '../types/pdf';
import { formatBytes, renderPageHighResPreview } from '../utils/pdfEngine';
import { logger } from '../utils/logger';

import { useDialog } from '../utils/useDialog';
interface PreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  originalDoc: PDFDocumentInfo | null;
  compressResult: CompressionResult | null;
  initialPage?: number;
}

type ViewMode = 'compressed' | 'original' | 'split';

export const PreviewModal: React.FC<PreviewModalProps> = ({
  isOpen,
  onClose,
  originalDoc,
  compressResult,
  initialPage = 1,
}) => {
  const dialogRef = useDialog<HTMLDivElement>(isOpen, onClose);
  const [currentPage, setCurrentPage] = useState<number>(initialPage);
  const [viewMode, setViewMode] = useState<ViewMode>(compressResult ? 'compressed' : 'original');
  const [zoomLevel, setZoomLevel] = useState<number>(100);

  // Previews cache: key = `${mode}_${pageNumber}`, value = dataUrl
  const [previewCache, setPreviewCache] = useState<Record<string, string>>({});
  const [isLoadingPage, setIsLoadingPage] = useState(false);

  // Total pages
  const totalPages = originalDoc?.pageCount || 1;

  // Sync initial page when modal opens
  useEffect(() => {
    if (isOpen) {
      setCurrentPage(initialPage);
      setViewMode(compressResult ? 'compressed' : 'original');
      setZoomLevel(100);
    }
  }, [isOpen, initialPage, compressResult]);

  // Load preview for current page and view mode
  useEffect(() => {
    if (!isOpen || !originalDoc) return;

    const docInfo = originalDoc;
    let isMounted = true;

    async function loadPreviews() {
      // Determine what needs to be loaded
      const needsOriginal = viewMode === 'original' || viewMode === 'split';
      const needsCompressed = (viewMode === 'compressed' || viewMode === 'split') && compressResult?.compressedBytes;

      const origKey = `orig_${currentPage}`;
      const compKey = `comp_${currentPage}`;

      const origRawBytes = docInfo.rawBytes;
      const compRawBytes = compressResult?.compressedBytes;
      const loadTasks: Promise<void>[] = [];

      if (needsOriginal && !previewCache[origKey]) {
        loadTasks.push(
          (async () => {
            try {
              const url = await renderPageHighResPreview(origRawBytes, currentPage, 1200);
              if (isMounted && url) {
                setPreviewCache((prev) => ({ ...prev, [origKey]: url }));
              }
            } catch (err) {
              logger.warn('PreviewModal', `Failed to render original preview page ${currentPage}`, err);
            }
          })()
        );
      }

      if (needsCompressed && !previewCache[compKey] && compRawBytes) {
        loadTasks.push(
          (async () => {
            try {
              const url = await renderPageHighResPreview(compRawBytes, currentPage, 1200);
              if (isMounted && url) {
                setPreviewCache((prev) => ({ ...prev, [compKey]: url }));
              }
            } catch (err) {
              logger.warn('PreviewModal', `Failed to render compressed preview page ${currentPage}`, err);
            }
          })()
        );
      }

      if (loadTasks.length > 0) {
        setIsLoadingPage(true);
        await Promise.all(loadTasks);
        if (isMounted) setIsLoadingPage(false);
      }
    }

    loadPreviews();

    return () => {
      isMounted = false;
    };
  }, [isOpen, currentPage, viewMode, originalDoc, compressResult, previewCache]);

  if (!isOpen || !originalDoc) return null;

  const origPreview = previewCache[`orig_${currentPage}`];
  const compPreview = previewCache[`comp_${currentPage}`];

  // Zoom handlers
  const handleZoomIn = () => setZoomLevel((z) => Math.min(220, z + 20));
  const handleZoomOut = () => setZoomLevel((z) => Math.max(60, z - 20));
  const handleResetZoom = () => setZoomLevel(100);

  // Page handlers
  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage((p) => p + 1);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage((p) => p - 1);
    }
  };

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="תצוגה מקדימה ובדיקת איכות"
      className="outline-none fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
      dir="rtl"
    >
      <div className="relative w-full max-w-5xl h-[92vh] max-h-[900px] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Top Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-950/90 border-b border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 text-blue-400 flex items-center justify-center shrink-0">
              <Eye className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-white truncate max-w-[200px] sm:max-w-md">
                תצוגה מקדימה ובדיקת איכות
              </h3>
              <p className="text-[11px] text-slate-400 truncate max-w-[200px] sm:max-w-md">
                {originalDoc.fileName} · עמוד {currentPage} מתוך {totalPages}
              </p>
            </div>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs font-semibold">
            {compressResult && (
              <button
                type="button"
                onClick={() => setViewMode('compressed')}
                className={`px-3 py-1.5 rounded-lg transition-all touch-manipulation flex items-center gap-1.5 ${
                  viewMode === 'compressed'
                    ? 'bg-emerald-500 text-slate-950 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>דחוס ({formatBytes(compressResult.compressedSize)})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setViewMode('original')}
              className={`px-3 py-1.5 rounded-lg transition-all touch-manipulation flex items-center gap-1.5 ${
                viewMode === 'original'
                  ? 'bg-blue-600 text-white font-bold shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>מקור ({formatBytes(originalDoc.fileSize)})</span>
            </button>

            {compressResult && (
              <button
                type="button"
                onClick={() => setViewMode('split')}
                className={`hidden md:flex px-3 py-1.5 rounded-lg transition-all touch-manipulation items-center gap-1.5 ${
                  viewMode === 'split'
                    ? 'bg-amber-400 text-slate-950 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Split className="w-3.5 h-3.5" />
                <span>השוואה צד-לצד</span>
              </button>
            )}
          </div>

          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור"
            className="w-8 h-8 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-all touch-manipulation"
            title="סגור תצוגה מקדימה"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Diagnostic Quality Strip */}
        <div className="bg-slate-950/60 border-b border-slate-800/80 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-3">
            {compressResult ? (
              <span className="text-emerald-300 font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>
                  חיסכון של <span className="font-bold">{compressResult.savedPercent}%</span> בנפח הקובץ — כתב היד והנוסחאות נשמרים ברורים וקריאים
                </span>
              </span>
            ) : (
              <span className="text-slate-300">
                מציג את הקובץ המקורי ברזולוציה מלאה
              </span>
            )}
          </div>

          {/* Zoom and Page Navigation Controls */}
          <div className="flex items-center gap-2">
            {/* Zoom Stepper */}
            <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
              <button
                type="button"
                onClick={handleZoomOut}
                className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center touch-manipulation"
                title="הקטן תצוגה"
              >
                <ZoomOut className="w-3 h-3" />
              </button>
              <span className="text-[11px] font-mono px-1 text-slate-300 w-10 text-center">
                {zoomLevel}%
              </span>
              <button
                type="button"
                onClick={handleZoomIn}
                className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center touch-manipulation"
                title="הגדל תצוגה"
              >
                <ZoomIn className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={handleResetZoom}
                className="px-1.5 h-6 text-[10px] text-slate-400 hover:text-white rounded hover:bg-slate-800"
                title="איפוס ל-100%"
              >
                איפוס
              </button>
            </div>

            {/* Page Navigator */}
            <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={handlePrevPage}
                className="w-7 h-7 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 flex items-center justify-center touch-manipulation"
                title="עמוד קודם"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <span className="text-xs font-mono font-bold px-2 text-white">
                {currentPage} / {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={handleNextPage}
                className="w-7 h-7 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 flex items-center justify-center touch-manipulation"
                title="עמוד הבא"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Main Canvas / Image Display Area */}
        <div className="flex-1 bg-slate-950 p-4 overflow-auto flex items-center justify-center">
          {isLoadingPage ? (
            <div className="text-center space-y-3 py-12">
              <div className="w-10 h-10 mx-auto border-3 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
              <p className="text-xs text-slate-400">טוען תצוגת עמוד {currentPage} ברזולוציה גבוהה...</p>
            </div>
          ) : viewMode === 'split' ? (
            /* Side-by-side comparison mode */
            <div className="grid grid-cols-2 gap-4 w-full h-full max-w-5xl">
              {/* Left Column: Original */}
              <div className="flex flex-col items-center gap-2 bg-slate-900/60 border border-slate-800 rounded-xl p-3">
                <div className="text-xs font-bold text-blue-300 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  <span>קובץ מקורי ({formatBytes(originalDoc.fileSize)})</span>
                </div>
                <div className="flex-1 overflow-auto w-full flex items-center justify-center">
                  {origPreview ? (
                    <img
                      src={origPreview}
                      alt={`מקור עמוד ${currentPage}`}
                      className="max-h-[62vh] object-contain rounded-lg shadow-md transition-transform"
                      style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'center center' }}
                    />
                  ) : (
                    <div className="text-xs text-slate-400">טוען מקור...</div>
                  )}
                </div>
              </div>

              {/* Right Column: Compressed */}
              <div className="flex flex-col items-center gap-2 bg-slate-900/60 border border-emerald-500/30 rounded-xl p-3">
                <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>קובץ דחוס ({compressResult ? formatBytes(compressResult.compressedSize) : ''})</span>
                </div>
                <div className="flex-1 overflow-auto w-full flex items-center justify-center">
                  {compPreview ? (
                    <img
                      src={compPreview}
                      alt={`דחוס עמוד ${currentPage}`}
                      className="max-h-[62vh] object-contain rounded-lg shadow-md transition-transform"
                      style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'center center' }}
                    />
                  ) : (
                    <div className="text-xs text-slate-400">טוען דחוס...</div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* Single page full view mode */
            <div className="w-full h-full flex flex-col items-center justify-center overflow-auto">
              {viewMode === 'compressed' ? (
                compPreview ? (
                  <img
                    src={compPreview}
                    alt={`עמוד ${currentPage} דחוס`}
                    className="max-h-[68vh] object-contain rounded-lg shadow-2xl transition-transform"
                    style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'center center' }}
                  />
                ) : (
                  <div className="text-xs text-slate-400">טוען תצוגה מקדימה...</div>
                )
              ) : (
                origPreview ? (
                  <img
                    src={origPreview}
                    alt={`עמוד ${currentPage} מקור`}
                    className="max-h-[68vh] object-contain rounded-lg shadow-2xl transition-transform"
                    style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'center center' }}
                  />
                ) : (
                  <div className="text-xs text-slate-400">טוען תצוגה מקדימה...</div>
                )
              )}
            </div>
          )}
        </div>

        {/* Bottom Actions Footer */}
        <div className="px-4 py-3 bg-slate-950/95 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>ניתן להגדיל עם זכוכית המגדלת כדי לבדוק נוסחאות, שברים וכתב יד.</span>
          </div>

          <div className="flex items-center gap-2">
            {compressResult && (
              <a
                href={compressResult.downloadUrl}
                download={compressResult.fileName}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs rounded-xl flex items-center gap-1.5 shadow-md shadow-emerald-500/20 transition-all touch-manipulation"
              >
                <Download className="w-4 h-4 stroke-[2.5]" />
                <span>הורד את הקובץ הדחוס ({formatBytes(compressResult.compressedSize)})</span>
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition-colors touch-manipulation"
            >
              סגור תצוגה
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
