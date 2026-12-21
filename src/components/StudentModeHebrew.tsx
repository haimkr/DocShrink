import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  UploadCloud,
  FileText,
  Sparkles,
  Zap,
  Scissors,
  Download,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  FolderDown,
  ShieldCheck,
  FileCheck2,
  Minus,
  Plus,
  HelpCircle,
  ArrowDown,
  Terminal,
  Layers,
  Palette,
  Eye,
  ChevronLeft,
} from 'lucide-react';
import type { PDFDocumentInfo, CompressionResult, SplitPart, CompressionPreset } from '../types/pdf';
import {
  formatBytes,
  compressPdfDocument,
  calculateTargetSizeSplitRanges,
  splitPdfDocument,
  downloadMultiplePdfsDirectly,
  triggerDirectDownload,
  createZipFromParts,
  renderBatchThumbnails,
} from '../utils/pdfEngine';
import { PreviewModal } from './PreviewModal';
import { logger } from '../utils/logger';

interface StudentModeHebrewProps {
  document: PDFDocumentInfo | null;
  onFileSelect: (file: File) => void;
  onLoadSample: (presetId?: string) => void;
  onRemoveDocument: () => void;
  isLoadingDoc: boolean;
  loadingStatus: string;
  onOpenHelp?: () => void;
  onOpenDebugLogs?: () => void;
}

export const StudentModeHebrew: React.FC<StudentModeHebrewProps> = ({
  document: doc,
  onFileSelect,
  onLoadSample,
  onRemoveDocument,
  isLoadingDoc,
  loadingStatus,
  onOpenHelp,
  onOpenDebugLogs,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const processedDocIdRef = useRef<string | null>(null);

  // In-app error toast instead of window.alert
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Default target is 4.5 MB - safe zone for 5 MB student limits!
  const [targetSizeMB, setTargetSizeMB] = useState<number>(4.5);

  // Grayscale toggle
  const [isGrayscale, setIsGrayscale] = useState<boolean>(false);

  // Compression strength preset ('balanced' | 'strong' | 'extreme')
  const [compressionPreset, setCompressionPreset] = useState<CompressionPreset>('balanced');

  // Compression state
  const [isCompressing, setIsCompressing] = useState(false);
  const [compressProgress, setCompressProgress] = useState<{ percent: number; label: string } | null>(null);
  const [compressResult, setCompressResult] = useState<CompressionResult | null>(null);

  // Split state
  const [isSplitting, setIsSplitting] = useState(false);
  const [splitParts, setSplitParts] = useState<SplitPart[] | null>(null);
  const [isDownloadingAll, setIsDownloadingAll] = useState(false);

  // Preview Modal state
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewPage, setPreviewPage] = useState(1);

  // Live progressive thumbnails map (pageNumber -> dataUrl)
  const [pageThumbnails, setPageThumbnails] = useState<Record<number, string>>({});

  // Progressive background thumbnail loader for page grid
  // Progressive background thumbnail loader for page grid
  // Crucial mobile optimization: NEVER run thumbnails while active compression is processing
  useEffect(() => {
    if (!doc || isCompressing) {
      if (!doc) setPageThumbnails({});
      return;
    }

    let isMounted = true;
    const pagesToRender = doc.pages.slice(0, 6).map((p) => p.pageNumber);
    const docRawBytes = doc.rawBytes;
    const bytesToRender = compressResult?.compressedBytes || docRawBytes;

    renderBatchThumbnails(bytesToRender, pagesToRender, 160, (pageNum, dataUrl) => {
      if (isMounted) {
        setPageThumbnails((prev) => ({ ...prev, [pageNum]: dataUrl }));
      }
    }).catch((err) => {
      logger.warn('StudentMode', 'Thumbnail rendering bypassed safely', err);
    });

    return () => {
      isMounted = false;
    };
  }, [doc, compressResult, isCompressing]);

  const handleOpenPreview = (pageNumber = 1) => {
    setPreviewPage(pageNumber);
    setIsPreviewOpen(true);
  };

  // Calculations according to the document itself
  const targetBytes = targetSizeMB * 1024 * 1024;
  const isOverTarget = doc ? doc.fileSize > targetBytes : false;

  // Safe page count calculation based on document's actual weight per page
  const avgBytesPerPage = doc ? Math.round(doc.fileSize / Math.max(1, doc.pageCount)) : 0;
  // The same calculation the split itself uses, so the suggestion always matches the result
  const splitRanges = doc
    ? calculateTargetSizeSplitRanges(doc.pageCount, doc.fileSize, targetSizeMB)
    : [];
  const safePagesPerPart = splitRanges.length ? splitRanges[0].endPage : 1;
  const recommendedPartsCount = Math.max(1, splitRanges.length);
  const canSplit = (doc?.pageCount ?? 0) > 1;

  // Perform compression function
  const executeCompress = useCallback(
    async (
      documentToCompress: PDFDocumentInfo,
      targetMB: number,
      grayscale: boolean,
      preset: CompressionPreset = 'balanced'
    ) => {
      try {
        setIsCompressing(true);
        setCompressProgress({ percent: 5, label: 'מכין קובץ לדחיסה מהירה...' });
        setErrorMessage(null);
        logger.info(
          'StudentMode',
          `Auto-compressing document: ${documentToCompress.fileName} (Target: ${targetMB}MB, Grayscale: ${grayscale}, Preset: ${preset})`
        );

        const quality = preset === 'extreme' ? 0.42 : preset === 'strong' ? 0.52 : 0.62;
        const dpiScale = preset === 'extreme' ? 0.80 : preset === 'strong' ? 0.92 : 1.05;

        const result = await compressPdfDocument(
          documentToCompress,
          {
            targetSizeMB: targetMB,
            preset,
            quality,
            dpiScale,
            grayscale,
            cleanMetadata: true,
          },
          (percent, label) => {
            setCompressProgress({ percent, label });
          }
        );

        setCompressResult(result);
        setCompressProgress(null);
        logger.info(
          'StudentMode',
          `Compression complete: reduced to ${formatBytes(result.compressedSize)} (-${result.savedPercent}%)`
        );
      } catch (err) {
        logger.error('StudentMode', 'Compression failed', err);
        setCompressProgress(null);
        setErrorMessage('אירעה שגיאה בעת דחיסת הקובץ. ניתן להשתמש באפשרות הפיצול.');
      } finally {
        setIsCompressing(false);
      }
    },
    []
  );

  // Perform split function
  const executeSplit = useCallback(
    async (documentToSplit: PDFDocumentInfo, targetMB: number) => {
      try {
        setIsSplitting(true);
        setErrorMessage(null);
        logger.info('StudentMode', `Splitting document: ${documentToSplit.fileName} (Target: ${targetMB}MB)`);

        const ranges = calculateTargetSizeSplitRanges(
          documentToSplit.pageCount,
          documentToSplit.fileSize,
          targetMB
        );
        const parts = await splitPdfDocument(
          documentToSplit.rawBytes,
          documentToSplit.fileName,
          ranges
        );

        setSplitParts(parts);
        logger.info('StudentMode', `Splitting complete: created ${parts.length} parts`);
      } catch (err) {
        logger.error('StudentMode', 'Splitting failed', err);
        setErrorMessage('אירעה שגיאה בפיצול הקובץ. נסה שוב או פתח את יומן הדיבוג.');
      } finally {
        setIsSplitting(false);
      }
    },
    []
  );

  // AUTO-COMPRESS ON UPLOAD!
  // When a file is uploaded, automatically compress it straightaway and give the download option immediately!
  // No questions, no roadblocks.
  useEffect(() => {
    if (!doc) {
      processedDocIdRef.current = null;
      return;
    }

    // Only trigger once per unique document load
    if (doc.id !== processedDocIdRef.current) {
      processedDocIdRef.current = doc.id;
      setCompressResult(null);
      setSplitParts(null);
      setErrorMessage(null);

      // Compress immediately on upload!
      executeCompress(doc, targetSizeMB, isGrayscale, compressionPreset);
    }
  }, [doc, targetSizeMB, isGrayscale, compressionPreset, executeCompress]);

  // Gentle scroll to results without causing mobile browser viewport zoom or jitter
  useEffect(() => {
    if (compressResult || splitParts) {
      setTimeout(() => {
        if (resultsRef.current) {
          const rect = resultsRef.current.getBoundingClientRect();
          window.scrollBy({
            top: rect.top - 80,
            behavior: 'smooth',
          });
        }
      }, 150);
    }
  }, [compressResult, splitParts]);

  // Stepper handlers (+ / -)
  const handleIncreaseTarget = () => {
    const newTarget = Math.min(50, Math.round((targetSizeMB + 0.5) * 10) / 10);
    setTargetSizeMB(newTarget);
    if (doc) {
      executeCompress(doc, newTarget, isGrayscale, compressionPreset);
    }
  };

  const handleDecreaseTarget = () => {
    const newTarget = Math.max(1.0, Math.round((targetSizeMB - 0.5) * 10) / 10);
    setTargetSizeMB(newTarget);
    if (doc) {
      executeCompress(doc, newTarget, isGrayscale, compressionPreset);
    }
  };

  // Toggle Grayscale
  const handleToggleGrayscale = () => {
    const newGrayscale = !isGrayscale;
    setIsGrayscale(newGrayscale);
    if (doc) {
      executeCompress(doc, targetSizeMB, newGrayscale, compressionPreset);
    }
  };

  // Select Compression Preset
  const handleSelectPreset = (newPreset: CompressionPreset) => {
    setCompressionPreset(newPreset);
    if (doc) {
      executeCompress(doc, targetSizeMB, isGrayscale, newPreset);
    }
  };

  // "דחוס עוד" - Compress Even Further Action
  const handleCompressMore = () => {
    if (!doc) return;
    let nextPreset: CompressionPreset = 'strong';
    let nextGrayscale = isGrayscale;
    let nextTarget = targetSizeMB;

    if (compressionPreset === 'balanced') {
      nextPreset = 'strong';
    } else if (compressionPreset === 'strong') {
      nextPreset = 'extreme';
      nextGrayscale = true;
    } else {
      nextPreset = 'extreme';
      nextGrayscale = true;
      nextTarget = Math.max(1.0, Math.round((targetSizeMB - 0.5) * 10) / 10);
      setTargetSizeMB(nextTarget);
    }

    setCompressionPreset(nextPreset);
    setIsGrayscale(nextGrayscale);
    executeCompress(doc, nextTarget, nextGrayscale, nextPreset);
  };

  // Drag & drop
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
        logger.info('StudentMode', `File dropped: ${file.name} (${file.size} bytes)`);
        setErrorMessage(null);
        setCompressResult(null);
        setSplitParts(null);
        onFileSelect(file);
      } else {
        setErrorMessage('נא לבחור קובץ PDF בלבד.');
        logger.warn('StudentMode', 'Non-PDF file dropped', { type: file.type, name: file.name });
      }
    }
  };

  // Direct sequential PDF downloads (no zip required for students!)
  const handleDownloadAllDirectly = async () => {
    if (!splitParts) return;
    try {
      setIsDownloadingAll(true);
      logger.info('StudentMode', `Triggering direct sequential downloads for ${splitParts.length} parts`);
      await downloadMultiplePdfsDirectly(splitParts, 400);
    } catch (err) {
      logger.error('StudentMode', 'Direct download failed', err);
    } finally {
      setIsDownloadingAll(false);
    }
  };

  // Secondary ZIP option
  const handleDownloadZip = async () => {
    if (!splitParts || !doc) return;
    try {
      logger.info('StudentMode', 'Creating ZIP file from parts');
      const zipBlob = await createZipFromParts(splitParts);
      const url = URL.createObjectURL(zipBlob);
      triggerDirectDownload(url, `${doc.fileName.replace(/\.pdf$/i, '')}_parts.zip`);
    } catch (err) {
      logger.error('StudentMode', 'ZIP creation failed', err);
    }
  };

  // Download original doc as-is (e.g. if already within limit)
  const handleDownloadOriginal = () => {
    if (!doc) return;
    logger.info('StudentMode', `Downloading original file as-is: ${doc.fileName}`);
    const blob = new Blob([doc.rawBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    triggerDirectDownload(url, doc.fileName);
  };

  // Safe scroll to results helper
  const scrollToResults = () => {
    if (resultsRef.current) {
      const rect = resultsRef.current.getBoundingClientRect();
      window.scrollBy({ top: rect.top - 80, behavior: 'smooth' });
    }
  };

  // Read aloud by screen readers when the state changes
  const statusMessage = isCompressing
    ? 'דוחס את הקובץ'
    : isSplitting
      ? 'מפצל את הקובץ'
      : splitParts
        ? `נוצרו ${splitParts.length} קבצים להורדה`
        : compressResult
          ? `הקובץ מוכן להורדה, ${formatBytes(compressResult.compressedSize)}`
          : '';

  return (
    <div className="space-y-6 sm:space-y-8 max-w-2xl mx-auto px-1 sm:px-0 pb-36 sm:pb-40" dir="rtl">
      <p role="status" className="sr-only">{statusMessage}</p>
      {/* Friendly Hero Header */}
      <div className="text-center space-y-2.5 pt-1">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/25 text-blue-300">
          <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>דחיסה אוטומטית מהירה לתלמידים ולסטודנטים</span>
        </div>

        <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-white tracking-tight leading-snug [text-wrap:balance]">
          צמצום קובצי PDF לשיתוף מיידי
        </h1>

        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-lg mx-auto [text-wrap:balance]">
          מעלים את הקובץ והוא נדחס אוטומטית מתחת ל-<span className="text-amber-400 font-bold font-mono">4.5 מגה</span> (טווח בטוח ליעד 5MB), עם אפשרות פיצול חכמה לפי מספר עמודים בטוח.
        </p>

        {/* Target Size Stepper Bar & Diagnostic Controls */}
        <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-1.5 sm:px-3 sm:py-2 flex items-center gap-2 shadow-md">
            <span className="text-xs text-slate-300 font-medium">יעד גודל:</span>

            {/* Stepper with - and + */}
            <div className="flex items-center gap-1 bg-slate-950 border border-slate-700/80 rounded-lg p-0.5">
              <button
                type="button"
                onClick={handleDecreaseTarget}
                className="w-7 h-7 rounded-md bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 flex items-center justify-center transition-all touch-manipulation"
                title="הקטן יעד"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>

              <div className="px-1.5 min-w-[64px] text-center font-mono font-bold text-xs sm:text-sm text-amber-400 tabular-nums">
                {targetSizeMB} MB
              </div>

              <button
                type="button"
                onClick={handleIncreaseTarget}
                className="w-7 h-7 rounded-md bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 flex items-center justify-center transition-all touch-manipulation"
                title="הגדל יעד"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <span className="text-[11px] text-slate-400 hidden sm:inline">
              (מומלץ 4.5MB לשליחה בטוחה בג׳ימייל/קלאסרום)
            </span>
          </div>

          {/* Compression Strength Selector ("דחוס עוד" option) */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-1 flex items-center gap-1 shadow-md">
            <span className="text-[11px] text-slate-400 font-medium px-1.5">עוצמת דחיסה:</span>
            <button
              type="button"
              onClick={() => handleSelectPreset('balanced')}
              className={`min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-all touch-manipulation ${
                compressionPreset === 'balanced'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              רגילה
            </button>
            <button
              type="button"
              onClick={() => handleSelectPreset('strong')}
              className={`min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-all touch-manipulation flex items-center gap-1 ${
                compressionPreset === 'strong'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Zap className="w-3 h-3 fill-current" />
              <span>דחוס עוד</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectPreset('extreme')}
              className={`min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-all touch-manipulation ${
                compressionPreset === 'extreme'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              מקסימלית
            </button>
          </div>

          {/* Grayscale Quick Toggle */}
          <button
            type="button"
            onClick={handleToggleGrayscale}
            className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm active:scale-95 touch-manipulation border ${
              isGrayscale
                ? 'bg-emerald-600/30 border-emerald-500/50 text-emerald-300'
                : 'bg-slate-900/90 hover:bg-slate-800 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
            title="המרה לשחור-לבן כדי להקטין עוד קצת את הקובץ"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>{isGrayscale ? '✓ שחור-לבן פעיל' : 'שחור-לבן'}</span>
          </button>

          {onOpenHelp && (
            <button
              type="button"
              onClick={onOpenHelp}
              className="min-h-[36px] px-3 py-1.5 bg-slate-900/90 hover:bg-slate-800 border border-blue-500/30 text-blue-300 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm active:scale-95 touch-manipulation"
            >
              <HelpCircle className="w-3.5 h-3.5 text-blue-400" />
              <span>איך זה עובד?</span>
            </button>
          )}

          {onOpenDebugLogs && (
            <button
              type="button"
              onClick={onOpenDebugLogs}
              className="min-h-[36px] px-2.5 py-1.5 bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-slate-400 hover:text-slate-200 rounded-xl text-xs flex items-center gap-1 transition-all shadow-sm active:scale-95 touch-manipulation"
              title="יומן בדיקות ודיבוג"
            >
              <Terminal className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden sm:inline">לוגים</span>
            </button>
          )}
        </div>
      </div>

      {/* In-app Error Toast */}
      {errorMessage && (
        <div role="alert" className="p-3 bg-rose-950/80 border border-rose-500/60 rounded-xl text-rose-200 text-xs flex items-center justify-between gap-2 shadow-lg animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-rose-300 hover:text-white text-xs px-2.5 py-1 rounded bg-rose-900/70 border border-rose-500/30 touch-manipulation"
          >
            סגור
          </button>
        </div>
      )}

      {/* State 1: Dropzone (No File Loaded) */}
      {!doc && (
        <div className="space-y-4">
          {isLoadingDoc ? (
            <div className="border border-slate-800 bg-slate-900/90 rounded-2xl p-8 sm:p-12 text-center shadow-xl">
              <div className="w-12 h-12 mx-auto mb-3 border-3 border-blue-500/20 border-t-blue-500 rounded-full animate-spin flex items-center justify-center" />
              <h3 className="text-base sm:text-lg font-bold text-white mb-1">טוען ומכין את הקובץ...</h3>
              <p className="text-xs text-slate-400">{loadingStatus || 'בודק את העמודים והמשקל...'}</p>
            </div>
          ) : (
            <>
              {/* Friendly Dropzone */}
              {/* Accessible Hidden Input with font-size: 16px to prevent mobile zoom */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="sr-only"
                style={{ fontSize: '16px' }}
                tabIndex={-1}
                aria-hidden="true"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    const file = e.target.files[0];
                    logger.info('StudentMode', `File selected: ${file.name} (${file.size} bytes)`);
                    setErrorMessage(null);
                    setCompressResult(null);
                    setSplitParts(null);
                    onFileSelect(file);
                  }
                }}
              />
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={handleDrop}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`outline-none focus-visible:ring-2 focus-visible:ring-blue-400 cursor-pointer transition-all duration-200 rounded-2xl border-2 border-dashed p-6 sm:p-10 text-center bg-slate-900/70 hover:bg-slate-900 active:scale-[0.99] touch-manipulation ${
                  isDragOver
                    ? 'border-blue-400 bg-blue-950/30'
                    : 'border-slate-800 hover:border-blue-500/60'
                }`}
              >

                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-blue-600/15 border border-blue-500/30 text-blue-400 mx-auto flex items-center justify-center mb-3">
                  <UploadCloud className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>

                <h2 className="text-lg sm:text-xl font-bold text-white mb-1 [text-wrap:balance]">
                  <span className="hidden sm:inline">גרור לכאן קובץ PDF או </span>
                  <span>לחץ לבחירת קובץ מהמכשיר</span>
                </h2>

                <p className="text-xs text-slate-400 mb-3 max-w-sm mx-auto">
                  הקובץ יידחס אוטומטית מיד עם העלאתו!
                </p>

                <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 bg-slate-950/70 border border-slate-800 px-3 py-1.5 rounded-lg">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>100% עיבוד בטוח במכשיר שלך · ללא שליחה לשרת</span>
                </div>
              </div>

              {/* Sample loader button */}
              <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-3.5 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs">
                <span className="text-slate-300 flex items-center gap-1.5 font-medium text-center sm:text-right">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                  רוצה לבדוק דחיסה אוטומטית ללא קובץ מוכן?
                </span>

                <button
                  type="button"
                  onClick={() => onLoadSample('deck')}
                  className="w-full sm:w-auto min-h-[40px] px-3.5 py-2 bg-slate-800 hover:bg-slate-700 active:scale-95 text-white font-semibold rounded-lg border border-slate-700 transition-all flex items-center justify-center gap-1.5 touch-manipulation shadow-sm"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>טען מצגת לדוגמה (6.4 מגה)</span>
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* State 2: Document Loaded */}
      {doc && (
        <div className="space-y-5">
          {/* File Card Header */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-white truncate max-w-[200px] sm:max-w-xs md:max-w-md">
                    {doc.fileName}
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5 font-mono">
                    <span className="text-slate-200 font-semibold">{formatBytes(doc.fileSize)}</span>
                    <span>·</span>
                    <span>{doc.pageCount} עמודים</span>
                    <span>·</span>
                    <span className="text-slate-400">~{formatBytes(avgBytesPerPage)}/עמוד</span>
                  </div>
                </div>
              </div>

              {/* Status Badge */}
              <div className="shrink-0">
                {isCompressing ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-300 bg-blue-500/15 border border-blue-500/30 px-2.5 py-1 rounded-md animate-pulse">
                    <div className="w-2.5 h-2.5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                    <span>דוחס אוטומטית...</span>
                  </span>
                ) : compressResult ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-1 rounded-md">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    <span>מוכן להורדה ({formatBytes(compressResult.compressedSize)})</span>
                  </span>
                ) : isOverTarget ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2 py-1 rounded-md">
                    <AlertTriangle className="w-3 h-3 text-amber-400" />
                    <span>מעל {targetSizeMB}MB</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-1 rounded-md">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    <span>מתאים לשליחה</span>
                  </span>
                )}
              </div>
            </div>

            {/* Quick Actions Row */}
            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
              <span className="text-xs text-slate-400">
                {isCompressing
                  ? '⚡ מעבד ומקטין את הקובץ ישירות בדפדפן...'
                  : compressResult
                  ? 'הקובץ נדחס ומוכן להורדה מיידית'
                  : 'ניתן להוריד ישירות או לפצל לחלקים'}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenPreview(1)}
                  className="min-h-[36px] text-xs text-blue-300 hover:text-white bg-slate-950 hover:bg-slate-800 border border-blue-500/40 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 active:scale-95 touch-manipulation"
                  title="פתח תצוגה מקדימה של המסמך"
                >
                  <Eye className="w-3.5 h-3.5 text-blue-400" />
                  <span>תצוגה מקדימה</span>
                </button>

                <button
                  type="button"
                  onClick={onRemoveDocument}
                  className="min-h-[36px] text-xs text-slate-400 hover:text-rose-300 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 active:scale-95 touch-manipulation"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>החלף קובץ</span>
                </button>
              </div>
            </div>
          </div>

          {/* Results Anchor */}
          <div ref={resultsRef} className="scroll-mt-6" />

          {/* Loading Indicator with Animated Progress Bar during compression */}
          {isCompressing && (
            <div className="bg-slate-900 border-2 border-blue-500/50 rounded-2xl p-6 sm:p-7 text-center space-y-4 shadow-xl">
              <div className="w-12 h-12 mx-auto rounded-full border-3 border-blue-500/20 border-t-blue-500 animate-spin flex items-center justify-center">
                <Zap className="w-5 h-5 text-amber-400" />
              </div>
              <div className="space-y-1">
                <h4 className="text-base sm:text-lg font-bold text-white">
                  {compressProgress?.label || 'דוחס את הקובץ אוטומטית...'}
                </h4>
                <p className="text-xs text-slate-400">
                  מייעל עמודים וטקסט כדי להוריד מיד — ללא צורך בשום פעולה נוספת
                </p>
              </div>

              {/* Animated Progress Bar */}
              <div className="max-w-md mx-auto space-y-1.5">
                <div className="h-2.5 w-full bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-400 transition-all duration-300 rounded-full"
                    style={{ width: `${Math.max(8, compressProgress?.percent || 15)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] font-mono text-slate-400 px-1">
                  <span className="truncate max-w-[200px]">{doc.fileName}</span>
                  <span className="text-amber-400 font-bold">{compressProgress?.percent || 15}%</span>
                </div>
              </div>
            </div>
          )}

          {/* Result 1: Compressed single file ready (Presented immediately!) */}
          {compressResult && !isCompressing && (
            <div className="bg-slate-900 border-2 border-emerald-500/70 rounded-2xl p-4 sm:p-6 shadow-2xl shadow-emerald-950/40 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <div className="inline-block px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold mb-0.5">
                    הדחיסה הצליחה · מוכן להורדה מיידית
                  </div>
                  <h4 className="text-base sm:text-lg font-bold text-white">
                    הקובץ מוכן להורדה!
                  </h4>
                  <p className="text-xs text-slate-300">
                    ירד מ-{formatBytes(compressResult.originalSize)} ל-
                    <span className="text-emerald-400 font-bold font-mono px-1">
                      {formatBytes(compressResult.compressedSize)}
                    </span>
                    (חיסכון של {compressResult.savedPercent}%)
                  </p>
                </div>
              </div>

              {/* Informative advice if slightly over target */}
              {compressResult.compressedSize > targetBytes && (
                <div className="bg-amber-950/40 border border-amber-500/40 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="font-bold">
                      הקובץ קוצץ אך שוקל {formatBytes(compressResult.compressedSize)} (מעט מעל יעד {targetSizeMB}MB)
                    </div>
                    <div className="text-slate-300">
                      באפשרותך להוריד אותו כעת, להפעיל כפתור "שחור-לבן" לחיסכון נוסף, או לפצל לפי העמודים המומלצים למטה.
                    </div>
                  </div>
                </div>
              )}

              {/* Big, touch-friendly direct download button & Quality Preview button */}
              <div className="pt-1 flex flex-col sm:flex-row gap-2.5">
                <a
                  href={compressResult.downloadUrl}
                  download={compressResult.fileName}
                  className="flex-1 min-h-[50px] py-3.5 px-5 bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 text-sm sm:text-base font-extrabold rounded-xl transition-all shadow-lg shadow-emerald-500/30 flex items-center justify-center gap-2 touch-manipulation ring-2 ring-emerald-400/50"
                >
                  <Download className="w-5 h-5 stroke-[2.5]" />
                  <span>הורד את קובץ ה-PDF הדחוס ({formatBytes(compressResult.compressedSize)})</span>
                </a>

                <button
                  type="button"
                  onClick={() => handleOpenPreview(1)}
                  className="min-h-[50px] py-3 px-4 bg-slate-800 hover:bg-slate-700 active:scale-[0.98] text-white text-xs sm:text-sm font-bold rounded-xl border border-slate-700 hover:border-blue-500/50 transition-all flex items-center justify-center gap-2 touch-manipulation shadow-md shrink-0"
                  title="בדוק איכות וקריאות עמודים לפני הורדה"
                >
                  <Eye className="w-4 h-4 text-blue-400" />
                  <span>בדוק איכות ותצוגה</span>
                </button>
              </div>

              {/* "דחוס עוד" - Compress Even Further Action Banner */}
              <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-2.5">
                <div className="text-xs text-slate-300">
                  <span className="font-semibold text-white">רוצה קובץ קל עוד יותר? </span>
                  <span className="text-slate-400">דחיסה חזקה יותר תחסוך עוד מקום</span>
                </div>
                <button
                  type="button"
                  onClick={handleCompressMore}
                  disabled={isCompressing}
                  className="w-full sm:w-auto min-h-[40px] px-4 py-2 bg-amber-500/15 hover:bg-amber-500/25 active:scale-95 text-amber-300 hover:text-amber-200 border border-amber-500/40 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all touch-manipulation shadow-sm"
                  title="הפעל דחיסה עמוקה יותר לקובץ קטן עוד יותר"
                >
                  <Zap className="w-4 h-4 fill-current text-amber-400" />
                  <span>⚡ דחוס עוד (קובץ קל יותר)</span>
                </button>
              </div>
            </div>
          )}

          {/* Result 2: Split Parts Ready (Direct PDF Downloads, NO ZIP REQUIRED!) */}
          {splitParts && !isSplitting && (
            <div className="bg-slate-900 border-2 border-amber-500/70 rounded-2xl p-4 sm:p-6 shadow-2xl shadow-amber-950/40 space-y-4">
              <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0">
                  <FileCheck2 className="w-6 h-6" />
                </div>
                <div>
                  <div className="inline-block px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold mb-0.5">
                    הפיצול הצליח · מוכן להורדה
                  </div>
                  <h4 className="text-base sm:text-lg font-bold text-white">
                    נוצרו {splitParts.length === 2 ? '2 קבצים' : `${splitParts.length} קבצים`} קלים להורדה
                  </h4>
                  <p className="text-[11px] sm:text-xs text-slate-300">
                    כל חלק הוא קובץ PDF אמיתי ועצמאי. לחץ על הכפתור להורדת כל הקבצים ישירות למכשיר:
                  </p>
                </div>
              </div>

              {/* Primary: 1-click Download All PDF Files Directly */}
              <button
                type="button"
                disabled={isDownloadingAll}
                onClick={handleDownloadAllDirectly}
                className="w-full min-h-[52px] py-3.5 px-4 bg-amber-400 hover:bg-amber-300 active:scale-[0.98] disabled:opacity-50 text-slate-950 text-sm sm:text-base font-extrabold rounded-xl transition-all shadow-lg shadow-amber-400/30 flex items-center justify-center gap-2 touch-manipulation ring-2 ring-amber-300/50"
              >
                <FolderDown className="w-5 h-5 stroke-[2.5]" />
                <span>
                  {isDownloadingAll
                    ? 'מוריד את הקבצים למכשיר...'
                    : `הורד את כל ${splitParts.length} הקבצים ישירות (ללא זיפ)`}
                </span>
              </button>

              {/* Individual Direct PDF File Download Cards */}
              <div className="space-y-2 pt-1">
                <span className="text-xs font-semibold text-slate-300 block">
                  או הורד קובץ בודד לפי העמודים:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {splitParts.map((part) => (
                    <div
                      key={part.partIndex}
                      className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2.5 hover:border-slate-700 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          חלק {part.partIndex}: עמודים {part.startPage}–{part.endPage}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                          {formatBytes(part.estimatedBytes)} · {part.pageCount} עמודים
                        </div>
                      </div>

                      {part.downloadUrl && (
                        <a
                          href={part.downloadUrl}
                          download={part.name}
                          className="min-h-[38px] px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shrink-0 shadow-sm touch-manipulation"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>הורד PDF</span>
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Secondary option: ZIP download if desired */}
              <div className="text-center pt-1 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={handleDownloadZip}
                  className="text-xs text-slate-400 hover:text-slate-200 underline transition-colors min-h-[36px] py-1 touch-manipulation"
                >
                  מעדיף להוריד כקובץ ZIP יחיד? לחץ כאן
                </button>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* SAFE PAGE CALCULATION SUGGESTION (ACCORDING TO THE DOC) */}
          {/* ======================================================== */}
          {canSplit && (
          <div className="border border-indigo-500/30 bg-gradient-to-r from-indigo-950/30 via-slate-900 to-indigo-950/20 rounded-2xl p-4 sm:p-5 shadow-lg space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 flex items-center justify-center shrink-0 mt-0.5">
                <Layers className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs sm:text-sm font-bold text-white">
                    חישוב עמודים בטוח למסמך זה (יעד {targetSizeMB}MB)
                  </h4>
                  <span className="text-[10px] font-semibold text-indigo-300 bg-indigo-500/20 px-2 py-0.2 rounded-full border border-indigo-500/30">
                    מחושב לפי הקובץ
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  המסמך שוקל בממוצע <span className="font-mono text-amber-300 font-bold">{formatBytes(avgBytesPerPage)}</span> לכל עמוד.
                  במידה ודרוש פיצול כך שכל חלק יישאר בוודאות מתחת לרף {targetSizeMB} מגה:
                </p>
                <div className="text-xs text-emerald-300 font-semibold pt-0.5">
                  👉 מומלץ לפצל לעד <span className="text-white underline font-bold font-mono">{safePagesPerPart} עמודים</span> בכל חלק — סך הכל {recommendedPartsCount} חלקים קלים.
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-slate-800/80">
              <button
                type="button"
                disabled={isSplitting}
                onClick={() => executeSplit(doc, targetSizeMB)}
                className="w-full sm:w-auto min-h-[38px] px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 touch-manipulation shadow-sm"
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>
                  {isSplitting
                    ? 'מפצל עמודים...'
                    : `פצל לקבצים נפרדים (עד ${safePagesPerPart} עמ׳ לחלק)`}
                </span>
              </button>
            </div>
          </div>
          )}

          {/* Quick Page Preview Grid */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-blue-400" />
                <span>עמודי המסמך ({doc.pageCount} עמודים) — לחץ על עמוד להגדלה ובדיקה</span>
              </span>
              <button
                type="button"
                onClick={() => handleOpenPreview(1)}
                className="text-blue-400 hover:text-blue-300 text-xs font-semibold flex items-center gap-1 hover:underline"
              >
                <span>פתח תצוגה מלאה</span>
                <ChevronLeft className="w-3 h-3" />
              </button>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {doc.pages.slice(0, 6).map((page) => {
                const thumb = pageThumbnails[page.pageNumber] || page.thumbnailUrl;
                return (
                  <button
                    key={page.pageNumber}
                    type="button"
                    onClick={() => handleOpenPreview(page.pageNumber)}
                    className="group relative bg-slate-950 border border-slate-800/90 hover:border-blue-500/80 rounded-lg overflow-hidden flex flex-col text-right transition-all hover:scale-[1.03] active:scale-95 shadow-sm touch-manipulation focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                    title={`לחץ לתצוגה מוגדלת של עמוד ${page.pageNumber}`}
                  >
                    <div className="aspect-[3/4] bg-slate-900 flex items-center justify-center overflow-hidden relative">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={`עמוד ${page.pageNumber}`}
                          className="w-full h-full object-contain"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-[10px] gap-1 p-1">
                          <div className="w-4 h-4 border-2 border-slate-700 border-t-blue-500 rounded-full animate-spin" />
                          <span>טוען...</span>
                        </div>
                      )}

                      {/* Hover Overlay */}
                      <div className="absolute inset-0 bg-blue-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                        <Eye className="w-5 h-5 drop-shadow" />
                      </div>
                    </div>
                    <div className="px-1 py-0.5 bg-slate-900 text-[10px] font-mono text-center text-slate-400 group-hover:text-blue-300 border-t border-slate-800 flex items-center justify-center gap-1">
                      <span>עמ׳ {page.pageNumber}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 1. SIDE FLOATING DOCK (ON THE SIDE - DESKTOP & TABLET) */}
      {/* ======================================================== */}
      {doc && (
        <aside
          aria-label="פאנל הורדה מהירה צדדי"
          className="hidden lg:flex fixed top-24 start-6 z-40 w-64 bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-2xl p-4 shadow-2xl flex-col gap-3 transition-all"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-xs font-bold text-white">סטטוס הורדה בצד</span>
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              {formatBytes(doc.fileSize)}
            </span>
          </div>

          <div className="text-xs text-slate-300 truncate" title={doc.fileName}>
            {doc.fileName}
          </div>

          {/* If compressed: Download Compressed PDF */}
          {compressResult && !isCompressing && (
            <div className="space-y-2">
              <div className="text-[11px] text-emerald-300 bg-emerald-950/40 border border-emerald-500/30 p-2 rounded-lg">
                ✅ מוכן להורדה! {formatBytes(compressResult.compressedSize)}
              </div>
              <a
                href={compressResult.downloadUrl}
                download={compressResult.fileName}
                className="w-full min-h-[42px] px-3 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/20 transition-all touch-manipulation"
              >
                <Download className="w-4 h-4 stroke-[2.5]" />
                <span>הורד קובץ PDF</span>
              </a>

              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => handleOpenPreview(1)}
                  className="flex-1 min-h-[34px] px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-lg flex items-center justify-center gap-1 transition-all touch-manipulation border border-slate-700"
                >
                  <Eye className="w-3 h-3 text-blue-400" />
                  <span>בדוק</span>
                </button>
                <button
                  type="button"
                  onClick={handleCompressMore}
                  className="flex-1 min-h-[34px] px-2 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-bold rounded-lg flex items-center justify-center gap-1 transition-all touch-manipulation border border-amber-500/40"
                  title="דחוס עוד"
                >
                  <Zap className="w-3 h-3 fill-current" />
                  <span>דחוס עוד</span>
                </button>
              </div>
            </div>
          )}

          {/* If compressing */}
          {isCompressing && (
            <div className="p-3 bg-blue-950/40 border border-blue-500/30 rounded-xl text-center space-y-2">
              <div className="w-5 h-5 mx-auto border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
              <span className="text-xs text-blue-300 font-semibold block">
                {compressProgress?.label || 'דוחס אוטומטית...'}
              </span>
              <div className="text-[11px] font-mono text-amber-400 font-bold">
                {compressProgress?.percent || 15}% הושלם
              </div>
            </div>
          )}

          {/* If split: Download All Parts */}
          {splitParts && (
            <div className="space-y-2">
              <div className="text-[11px] text-amber-300 bg-amber-950/40 border border-amber-500/30 p-2 rounded-lg">
                ✂️ {splitParts.length} קבצים מוכנים!
              </div>
              <button
                type="button"
                disabled={isDownloadingAll}
                onClick={handleDownloadAllDirectly}
                className="w-full min-h-[42px] px-3 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-amber-400/20 transition-all touch-manipulation"
              >
                <FolderDown className="w-4 h-4 stroke-[2.5]" />
                <span>הורד הכל למחשב</span>
              </button>
            </div>
          )}

          {/* Page Safety info in side dock */}
          {canSplit && (
          <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 space-y-1">
            <div className="text-slate-300 font-semibold">חישוב עמודים בטוח:</div>
            <div>עד <span className="text-amber-400 font-bold font-mono">{safePagesPerPart} עמודים</span> לחלק</div>
            <button
              type="button"
              onClick={() => executeSplit(doc, targetSizeMB)}
              disabled={isSplitting}
              className="w-full mt-1.5 py-1.5 px-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[11px] font-semibold flex items-center justify-center gap-1"
            >
              <Scissors className="w-3 h-3" />
              <span>פצל ל-{recommendedPartsCount} חלקים</span>
            </button>
          </div>
          )}
        </aside>
      )}

      {/* ======================================================== */}
      {/* 2. STICKY FLOATING BOTTOM DOCK (ALWAYS VISIBLE IN BOTTOM) */}
      {/* ======================================================== */}
      {doc && (
        <div
          role="region"
          aria-label="סרגל הורדה קבוע בתחתית המסך"
          className="fixed bottom-0 left-0 right-0 z-50 bg-slate-900/95 backdrop-blur-md border-t border-slate-700/90 shadow-[0_-8px_30px_rgba(0,0,0,0.7)] px-3 py-2.5 sm:px-6 sm:py-3"
          dir="rtl"
        >
          <div className="max-w-2xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5">
            {/* Status Info on Left (or Right in RTL) */}
            <div className="flex items-center gap-2.5 w-full sm:w-auto min-w-0 justify-between sm:justify-start">
              <div className="flex items-center gap-2 min-w-0">
                {isCompressing ? (
                  <div className="w-7 h-7 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                    <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : compressResult ? (
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                ) : splitParts ? (
                  <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                    <FileCheck2 className="w-4 h-4" />
                  </div>
                ) : (
                  <div className="w-7 h-7 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                )}

                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-white truncate max-w-[170px] sm:max-w-xs">
                    {isCompressing
                      ? (compressProgress?.label || 'דוחס אוטומטית כעת...')
                      : compressResult
                      ? 'הקובץ מוכן להורדה!'
                      : splitParts
                      ? `${splitParts.length} קבצי PDF מוכנים!`
                      : doc.fileName}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    {isCompressing
                      ? `${compressProgress?.percent || 15}% הושלם`
                      : compressResult
                      ? `${formatBytes(compressResult.compressedSize)} (חיסכון ${compressResult.savedPercent}%)`
                      : splitParts
                      ? `חולק ל-${splitParts.length} חלקים`
                      : `${formatBytes(doc.fileSize)} · יעד: ${targetSizeMB}MB`}
                  </div>
                </div>
              </div>

              {/* Mobile View Results Jump button */}
              {(compressResult || splitParts) && !isCompressing && (
                <button
                  type="button"
                  onClick={scrollToResults}
                  className="sm:hidden text-[11px] text-blue-300 hover:text-white flex items-center gap-1 bg-slate-800/80 px-2 py-1 rounded-md"
                >
                  <span>ראה הכל</span>
                  <ArrowDown className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Action Buttons in Sticky Bottom Dock */}
            <div className="w-full sm:w-auto flex items-center gap-2 shrink-0">
              {/* Preview Button in Sticky Dock */}
              <button
                type="button"
                onClick={() => handleOpenPreview(1)}
                className="min-h-[46px] px-3 py-2 bg-slate-800 hover:bg-slate-700 active:scale-[0.98] text-slate-200 hover:text-white font-bold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-1.5 border border-slate-700 transition-all touch-manipulation"
                title="בדוק איכות תמונה וטקסט"
              >
                <Eye className="w-4 h-4 text-blue-400" />
                <span className="hidden sm:inline">תצוגה מקדימה</span>
              </button>

              {/* Case A: Compressed file ready -> 1-click Download */}
              {compressResult && !isCompressing && (
                <>
                  <a
                    href={compressResult.downloadUrl}
                    download={compressResult.fileName}
                    className="flex-1 sm:flex-none min-h-[46px] px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-extrabold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition-all touch-manipulation ring-2 ring-emerald-300/40"
                  >
                    <Download className="w-4 h-4 stroke-[2.5]" />
                    <span>הורד קובץ PDF עכשיו ({formatBytes(compressResult.compressedSize)})</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleCompressMore}
                    className="hidden md:flex min-h-[46px] px-3 py-2 bg-amber-500/20 hover:bg-amber-500/30 active:scale-95 text-amber-300 font-bold text-xs rounded-xl items-center justify-center gap-1 border border-amber-500/40 transition-all touch-manipulation"
                    title="דחוס את הקובץ עוד יותר"
                  >
                    <Zap className="w-3.5 h-3.5 fill-current" />
                    <span>דחוס עוד</span>
                  </button>
                </>
              )}

              {/* Case B: Split parts ready -> 1-click Download All (No ZIP) */}
              {splitParts && (
                <button
                  type="button"
                  disabled={isDownloadingAll}
                  onClick={handleDownloadAllDirectly}
                  className="flex-1 sm:flex-none min-h-[46px] px-4 py-2.5 bg-amber-400 hover:bg-amber-300 active:scale-[0.98] disabled:opacity-50 text-slate-950 font-extrabold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-amber-400/25 transition-all touch-manipulation ring-2 ring-amber-300/40"
                >
                  <FolderDown className="w-4 h-4 stroke-[2.5]" />
                  <span>
                    {isDownloadingAll
                      ? 'מוריד...'
                      : `הורד ${splitParts.length} קבצים (ללא זיפ)`}
                  </span>
                </button>
              )}

              {/* Case C: Still compressing */}
              {isCompressing && (
                <div className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 bg-blue-600/50 text-blue-200 text-xs font-semibold rounded-xl flex items-center justify-center gap-2">
                  <div className="w-3.5 h-3.5 border-2 border-blue-300 border-t-transparent rounded-full animate-spin" />
                  <span>{compressProgress?.percent || 15}% — מכין קובץ...</span>
                </div>
              )}

              {/* Case D: Idle / Ready to compress */}
              {!compressResult && !splitParts && !isCompressing && (
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => executeCompress(doc, targetSizeMB, isGrayscale, compressionPreset)}
                    className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-blue-600/20 transition-all touch-manipulation"
                  >
                    <Zap className="w-4 h-4 fill-current text-amber-300" />
                    <span>⚡ צמצם קובץ עכשיו</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => executeSplit(doc, targetSizeMB)}
                    disabled={isSplitting}
                    className="flex-1 sm:flex-none min-h-[44px] px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all touch-manipulation"
                  >
                    <Scissors className="w-3.5 h-3.5" />
                    <span>{isSplitting ? 'מפצל...' : `פצל (${safePagesPerPart} עמ׳)`}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Quality Inspection & Fullscreen Preview Modal */}
      <PreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        originalDoc={doc}
        compressResult={compressResult}
        initialPage={previewPage}
      />
    </div>
  );
};
