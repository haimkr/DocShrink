import React, { useEffect, useState } from 'react';
import {
  FileDown,
  Sparkles,
  Scissors,
  ShieldCheck,
  Zap,
  Sliders,
  GraduationCap,
  ArrowRight,
  HelpCircle,
  Terminal,
  AlertTriangle,
  X,
  Smartphone,
} from 'lucide-react';
import type {
  PDFDocumentInfo,
  CompressionSettings,
  CompressionResult,
} from './types/pdf';
import {
  loadPdfDocument,
  compressPdfDocument,
  formatBytes,
} from './utils/pdfEngine';
import { generateSamplePdf } from './utils/samplePdfs';
import { logger } from './utils/logger';
import { useInstallOffer } from './utils/install';
import { APP_VERSION, useUpdateAvailable } from './utils/appVersion';
import { StudentModeHebrew } from './components/StudentModeHebrew';
import { Dropzone } from './components/Dropzone';
import { DocumentOverview } from './components/DocumentOverview';
import { CompressionControls } from './components/CompressionControls';
import { SplitAdvisorBanner } from './components/SplitAdvisorBanner';
import { CompressionResultCard } from './components/CompressionResultCard';
import { SplitManagerModal } from './components/SplitManagerModal';
import { FAQSection } from './components/FAQSection';
import { HowItWorksModal } from './components/HowItWorksModal';
import { DebugLogsModal } from './components/DebugLogsModal';

type AppMode = 'simple-hebrew' | 'expert-english';

export default function App() {
  // Default to the simple Hebrew student mode as requested!
  const [appMode, setAppMode] = useState<AppMode>('simple-hebrew');

  // Document state (persists across mode switches!)
  const [document, setDocument] = useState<PDFDocumentInfo | null>(null);
  const [isLoadingDoc, setIsLoadingDoc] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState('');
  const [loadingProgress, setLoadingProgress] = useState(0);

  // Global In-App Error Banner instead of window.alert
  const [globalError, setGlobalError] = useState<string | null>(null);

  // Settings default: 4.5 MB output size (safe zone for 5MB student limits!)
  const [settings, setSettings] = useState<CompressionSettings>({
    targetSizeMB: 4.5,
    preset: 'balanced',
    quality: 0.65,
    dpiScale: 1.15,
    grayscale: false,
    cleanMetadata: true,
  });

  const [isCompressing, setIsCompressing] = useState(false);
  const [compressionProgress, setCompressionProgress] = useState(0);
  const [compressionStatus, setCompressionStatus] = useState('');
  const [compressionResult, setCompressionResult] = useState<CompressionResult | null>(null);

  // Modals State
  const [isSplitModalOpen, setIsSplitModalOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isDebugLogsOpen, setIsDebugLogsOpen] = useState(false);

  // Handle uploaded file
  const handleFileSelect = async (file: File) => {
    try {
      setGlobalError(null);
      setIsLoadingDoc(true);
      setLoadingStatus(appMode === 'simple-hebrew' ? 'קורא את נתוני הקובץ...' : 'Reading document data...');
      setLoadingProgress(15);
      setCompressionResult(null);

      logger.info('App', `Loading user file: ${file.name} (${file.size} bytes)`);

      const arrayBuffer = await file.arrayBuffer();
      const docInfo = await loadPdfDocument(
        arrayBuffer,
        file.name,
        (progress, label) => {
          setLoadingProgress(progress);
          setLoadingStatus(label);
        }
      );

      setDocument(docInfo);
      logger.info('App', `Document loaded successfully: ${docInfo.fileName}, ${docInfo.pageCount} pages`);
    } catch (err: any) {
      logger.error('App', 'Failed to load PDF document', err);
      setGlobalError(
        appMode === 'simple-hebrew'
          ? 'לא הצלחנו לפתוח את הקובץ. ודא שזהו קובץ PDF תקין, בלי סיסמה ובלי הגבלת הרשאות.'
          : 'Unable to parse PDF. Make sure it is a valid PDF without a password or permission limits.'
      );
    } finally {
      setIsLoadingDoc(false);
    }
  };

  // Handle loading prebuilt realistic sample
  const handleLoadSample = async (presetId = 'deck') => {
    try {
      setGlobalError(null);
      setIsLoadingDoc(true);
      setLoadingStatus(
        appMode === 'simple-hebrew'
          ? 'מייצר קובץ מצגת לדוגמה (6.4 מגה)...'
          : 'Synthesizing high-resolution sample deck (~6.4 MB)...'
      );
      setLoadingProgress(25);
      setCompressionResult(null);

      logger.info('App', `Generating sample preset: ${presetId}`);

      const { bytes, fileName } = await generateSamplePdf(presetId, (prog, msg) => {
        setLoadingProgress(prog);
        setLoadingStatus(msg);
      });

      setLoadingStatus(
        appMode === 'simple-hebrew'
          ? 'מכין תצוגת עמודים...'
          : 'Extracting pages and thumbnails...'
      );
      const docInfo = await loadPdfDocument(bytes, fileName, (prog, label) => {
        setLoadingProgress(prog);
        setLoadingStatus(label);
      });

      setDocument(docInfo);
      logger.info('App', `Sample loaded: ${docInfo.fileName}`);
    } catch (err) {
      logger.error('App', 'Failed to generate sample PDF', err);
      setGlobalError(
        appMode === 'simple-hebrew'
          ? 'אירעה שגיאה ביצירת מסמך הדוגמה.'
          : 'Error generating sample document.'
      );
    } finally {
      setIsLoadingDoc(false);
    }
  };

  // Run Compression in Expert Mode
  const handleRunCompression = async () => {
    if (!document) return;

    try {
      setGlobalError(null);
      setIsCompressing(true);
      setCompressionProgress(0);
      setCompressionStatus('Starting compression pipeline...');
      logger.info('App', `Running expert compression on ${document.fileName}`);

      const result = await compressPdfDocument(
        document,
        settings,
        (progress, status) => {
          setCompressionProgress(progress);
          setCompressionStatus(status);
        }
      );

      setCompressionResult(result);
      logger.info('App', 'Expert compression finished', {
        compressedSize: result.compressedSize,
        savedPercent: result.savedPercent,
      });
    } catch (err) {
      logger.error('App', 'Compression failed', err);
      setGlobalError(
        appMode === 'simple-hebrew'
          ? 'תהליך הדחיסה נתקל בשגיאה. נסה פרופיל דחיסה אחר או פצל את העמודים.'
          : 'Compression process encountered an error. Please try another compression profile.'
      );
    } finally {
      setIsCompressing(false);
    }
  };

  const handleResetDocument = () => {
    logger.info('App', 'Document removed');
    setDocument(null);
    setCompressionResult(null);
  };

  const isHebrew = appMode === 'simple-hebrew';
  const installOffer = useInstallOffer();
  const isUpdateAvailable = useUpdateAvailable(document !== null || isLoadingDoc);
  const isPhone = window.matchMedia('(pointer: coarse)').matches;
  const installLabel = isHebrew
    ? isPhone ? 'הוספה למסך הבית' : 'הוספת קיצור דרך למחשב'
    : isPhone ? 'Add to Home Screen' : 'Add a shortcut';

  useEffect(() => {
    window.document.documentElement.lang = isHebrew ? 'he' : 'en';
  }, [isHebrew]);

  return (
    <div
      className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-blue-500/30 selection:text-blue-200"
      dir={isHebrew ? 'rtl' : 'ltr'}
    >
      {/* Top Header / Mode Switcher Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Logo & Product Identity */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-white flex items-center justify-center shadow-lg shadow-blue-500/25">
              <FileDown className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight text-white block leading-none">
                DocShrink
              </span>
              <span className="hidden sm:block text-[10px] text-slate-400 leading-tight font-medium">
                {isHebrew ? 'דחיסת PDF ופיצול עמודים' : 'Smart PDF Compressor'}
              </span>
            </div>
          </div>

          {/* Mode Switcher Pill */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-1 flex items-center gap-1 shadow-inner">
            <button
              type="button"
              onClick={() => {
                setAppMode('simple-hebrew');
                logger.info('App', 'Switched to Simple Hebrew Student Mode');
              }}
              className={`px-2.5 sm:px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap min-h-[36px] touch-manipulation active:scale-[0.98] ${
                isHebrew
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <GraduationCap className="hidden sm:block w-3.5 h-3.5" />
              <span>תלמידים</span>
              <span className="hidden md:inline">(עברית)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAppMode('expert-english');
                logger.info('App', 'Switched to English Expert Mode');
              }}
              className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap min-h-[36px] touch-manipulation active:scale-[0.98] ${
                !isHebrew
                  ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sliders className="hidden sm:block w-3.5 h-3.5" />
              <span>Expert</span>
              <span className="hidden md:inline">Mode</span>
            </button>
          </div>

          {/* Right Header Controls (Help, Debug Logs, & Sample) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsHelpOpen(true)}
              className="px-2.5 py-1.5 text-xs font-semibold text-blue-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-blue-500/30 rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap min-h-[36px] active:scale-[0.98] touch-manipulation shadow-sm"
              title={isHebrew ? 'איך זה עובד? הסבר קצר' : 'How it works'}
            >
              <HelpCircle className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden xs:inline sm:inline">{isHebrew ? 'איך זה עובד?' : 'Help'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsDebugLogsOpen(true)}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-200 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors hidden sm:flex items-center gap-1 whitespace-nowrap min-h-[36px] active:scale-[0.98] touch-manipulation"
              title={isHebrew ? 'יומן שגיאות ודיבוג' : 'Diagnostic Logs'}
            >
              <Terminal className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden sm:inline">{isHebrew ? 'לוגים' : 'Logs'}</span>
            </button>

            {/* Quick Sample Button (Desktop only in header to save mobile space) */}
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleLoadSample('deck')}
                className="px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700/80 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap min-h-[36px] active:scale-[0.98]"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>{isHebrew ? 'קובץ לדוגמה' : 'Sample PDF'}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Global In-App Toast Banner */}
      {globalError && (
        <div role="alert" className="bg-rose-950/90 border-b border-rose-500/50 px-4 py-2.5 text-rose-200 text-xs shadow-lg animate-in slide-in-from-top">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="truncate">{globalError}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsDebugLogsOpen(true)}
                className="underline text-rose-300 hover:text-white text-[11px]"
              >
                {isHebrew ? 'הצג פרטים ביומן' : 'View in Logs'}
              </button>
              <button
                type="button"
                onClick={() => setGlobalError(null)}
                aria-label={isHebrew ? 'סגור' : 'Close'}
                className="p-1 rounded bg-rose-900/60 hover:bg-rose-800 text-rose-300 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shown instead of reloading by itself while a file is open */}
      {isUpdateAvailable && (
        <div role="status" className="bg-slate-900 border-b border-slate-800 px-4 py-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-slate-200">
          <span>
            {isHebrew
              ? 'יש גרסה חדשה. הורידו קודם את הקובץ, ואז רעננו.'
              : 'A new version is available. Download your file first, then refresh.'}
          </span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-3 py-1.5 font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors min-h-[36px] touch-manipulation"
          >
            {isHebrew ? 'רענון' : 'Refresh'}
          </button>
        </div>
      )}

      {/* Install Offer (only where the browser supports it) */}
      {installOffer.canInstall && !installOffer.isDismissed && (
        <div className="bg-slate-900 border-b border-slate-800 px-4 py-2">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={installOffer.install}
              className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center gap-1.5 min-h-[36px] touch-manipulation"
            >
              <Smartphone className="w-4 h-4" />
              <span>{installLabel}</span>
            </button>
            <button
              type="button"
              onClick={installOffer.dismiss}
              aria-label={isHebrew ? 'סגירת ההצעה' : 'Dismiss this offer'}
              className="p-2.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="mt-1 text-center text-xs text-slate-400">
            {isHebrew ? 'נפתח כמו אפליקציה, בלי הורדה מחנות' : 'Opens like an app, with no app store download'}
          </p>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 md:py-10">
        {/* ======================================================== */}
        {/* MODE 1: SIMPLE HEBREW STUDENT MODE (MAIN / DEFAULT)     */}
        {/* ======================================================== */}
        {isHebrew && (
          <StudentModeHebrew
            document={document}
            onFileSelect={handleFileSelect}
            onLoadSample={(presetId) => handleLoadSample(presetId || 'deck')}
            onRemoveDocument={handleResetDocument}
            isLoadingDoc={isLoadingDoc}
            loadingStatus={loadingStatus}
            onOpenHelp={() => setIsHelpOpen(true)}
            onOpenDebugLogs={() => setIsDebugLogsOpen(true)}
          />
        )}

        {/* ======================================================== */}
        {/* MODE 2: ENGLISH EXPERT MODE (ADVANCED STUDIO)            */}
        {/* ======================================================== */}
        {!isHebrew && (
          <div className="space-y-10" dir="ltr">
            {/* Hero Section */}
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <div className="inline-flex items-center gap-2 text-xs text-blue-400 font-semibold px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20">
                <Zap className="w-3.5 h-3.5" />
                <span>Expert Studio: Target Output 4.5 MB Sharing Standard</span>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-tight">
                Reduce PDF Size for Instant Sharing.{' '}
                <span className="text-slate-400 block sm:inline font-normal">
                  Intelligent Page Splitting When Files Are Too Big.
                </span>
              </h1>

              <p className="text-sm md:text-base text-slate-400 max-w-2xl mx-auto leading-relaxed">
                Easily reduce document sizes to fit standard <span className="text-slate-200 font-semibold">4.5 MB</span> safe email and messaging thresholds. If a file remains too large, DocShrink automatically calculates and recommends page splits.
              </p>

              <div className="flex items-center justify-center gap-6 text-xs text-slate-400 pt-1">
                <span>4.5 MB Default Safe Target</span>
                <span aria-hidden="true">·</span>
                <span>Direct PDF & ZIP Downloads</span>
                <span aria-hidden="true">·</span>
                <span>Zero Server Uploads</span>
              </div>
            </div>

            {/* Dropzone if no document */}
            {!document && (
              <div id="compressor" className="pt-2">
                <Dropzone
                  onFileSelect={handleFileSelect}
                  onSelectSample={(id) => handleLoadSample(id)}
                  isLoading={isLoadingDoc}
                  loadingStatus={loadingStatus}
                  loadingProgress={loadingProgress}
                />
              </div>
            )}

            {/* Document loaded in Expert Mode */}
            {document && (
              <div className="space-y-8 max-w-5xl mx-auto">
                <SplitAdvisorBanner
                  currentSize={document.fileSize}
                  targetSizeMB={settings.targetSizeMB}
                  pageCount={document.pageCount}
                  onAutoSplit={() => setIsSplitModalOpen(true)}
                  onOpenSplitter={() => setIsSplitModalOpen(true)}
                  isCompressedState={false}
                />

                <DocumentOverview
                  document={document}
                  onRemove={handleResetDocument}
                  targetSizeMB={settings.targetSizeMB}
                />

                <CompressionControls
                  settings={settings}
                  onChangeSettings={setSettings}
                  onCompress={handleRunCompression}
                  onOpenSplitter={() => setIsSplitModalOpen(true)}
                  isProcessing={isCompressing}
                  fileSize={document.fileSize}
                  pageCount={document.pageCount}
                />

                {/* Read aloud by screen readers when the state changes */}
                <p role="status" className="sr-only">
                  {isCompressing
                    ? 'Compressing the file'
                    : compressionResult
                      ? `File ready to download, ${formatBytes(compressionResult.compressedSize)}`
                      : ''}
                </p>

                {isCompressing && (
                  <div className="border border-blue-500/30 bg-slate-900/90 rounded-xl p-6 text-center space-y-3 shadow-xl backdrop-blur-sm">
                    <div className="w-10 h-10 mx-auto rounded-full border-3 border-blue-500/20 border-t-blue-500 animate-spin flex items-center justify-center" />
                    <h4 className="text-base font-bold text-white">Compressing Document</h4>
                    <p className="text-xs text-slate-400">{compressionStatus}</p>
                    <div className="max-w-md mx-auto">
                      <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden mb-1">
                        <div
                          className="bg-blue-500 h-2 rounded-full transition-all duration-150"
                          style={{ width: `${compressionProgress}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono tabular-nums text-slate-400">
                        {compressionProgress}%
                      </span>
                    </div>
                  </div>
                )}

                {compressionResult && !isCompressing && (
                  <CompressionResultCard
                    result={compressionResult}
                    onReset={() => setCompressionResult(null)}
                    onOpenSplitter={() => setIsSplitModalOpen(true)}
                    onAutoSplit={() => setIsSplitModalOpen(true)}
                  />
                )}
              </div>
            )}

            <FAQSection />
          </div>
        )}
      </main>

      {/* Split Manager Modal (Shared) */}
      {document && (
        <SplitManagerModal
          document={document}
          targetSizeMB={settings.targetSizeMB}
          isOpen={isSplitModalOpen}
          onClose={() => setIsSplitModalOpen(false)}
        />
      )}

      {/* How it Works / Help Modal */}
      <HowItWorksModal
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
        isHebrew={isHebrew}
      />

      {/* Diagnostic Logs Modal */}
      <DebugLogsModal
        isOpen={isDebugLogsOpen}
        onClose={() => setIsDebugLogsOpen(false)}
        isHebrew={isHebrew}
      />

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-300">DocShrink</span>
            <span>·</span>
            <span>
              {isHebrew
                ? 'דחיסת PDF ופיצול עמודים מקומי בדפדפן'
                : 'Local Browser PDF Compressor & Page Splitter'}
            </span>
          </div>
          <div className="flex items-center gap-3 text-slate-400">
            <span>{isHebrew ? 'יעד מומלץ: 4.5 מגה (בטוח לרף 5MB)' : 'Safe 4.5 MB Target (under 5MB limits)'}</span>
            <span>·</span>
            <span>{isHebrew ? '100% עיבוד מקומי בדפדפן' : '100% Client-Side Privacy'}</span>
            <span>·</span>
            <button
              type="button"
              onClick={() => setIsDebugLogsOpen(true)}
              className="text-blue-400 hover:text-blue-300 underline"
            >
              {isHebrew ? 'יומן שגיאות ודיבוג' : 'Diagnostics & Logs'}
            </button>
          </div>
        </div>
        <p className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4 text-center text-xs text-slate-400 leading-relaxed">
          {isHebrew
            ? 'כלי קהילתי חינמי, ללא מטרות רווח, שניתן כמו שהוא וללא אחריות. שמרו את הקובץ המקורי ובדקו את התוצאה לפני ששולחים. '
            : 'A free, non-commercial community tool, provided as is and without warranty. Keep your original file and check the result before sending it. '}
          <a href="./third-party-licenses.txt" target="_blank" rel="noreferrer" className="text-blue-400 hover:text-blue-300 underline">
            {isHebrew ? 'רישיונות קוד פתוח' : 'Open source licenses'}
          </a>
          {installOffer.canInstall && (
            <>
              {' · '}
              <button type="button" onClick={installOffer.install} className="text-blue-400 hover:text-blue-300 underline">
                {installLabel}
              </button>
            </>
          )}
          {' · '}
          {isHebrew ? 'גרסה' : 'Version'} <span dir="ltr">{APP_VERSION}</span>
        </p>
      </footer>
    </div>
  );
}
