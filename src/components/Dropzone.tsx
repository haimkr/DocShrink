import React, { useRef, useState } from 'react';
import { UploadCloud, FileText, Sparkles, Shield, ArrowRight } from 'lucide-react';
import { SAMPLE_PRESETS } from '../utils/samplePdfs';

interface DropzoneProps {
  onFileSelect: (file: File) => void;
  onSelectSample: (presetId: string) => void;
  isLoading: boolean;
  loadingStatus?: string;
  loadingProgress?: number;
}

export const Dropzone: React.FC<DropzoneProps> = ({
  onFileSelect,
  onSelectSample,
  isLoading,
  loadingStatus,
  loadingProgress,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
        onFileSelect(file);
      }
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      onFileSelect(file);
    }
  };

  return (
    <div className="w-full">
      {/* Loading Overlay State */}
      {isLoading ? (
        <div className="border border-slate-800 bg-slate-900/90 rounded-2xl p-12 text-center max-w-3xl mx-auto shadow-2xl backdrop-blur-sm">
          <div className="w-16 h-16 mx-auto mb-6 relative flex items-center justify-center">
            <div className="w-16 h-16 rounded-full border-4 border-blue-500/20 border-t-blue-500 animate-spin" />
            <FileText className="w-6 h-6 text-blue-400 absolute" />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">Processing Document</h3>
          <p className="text-sm text-slate-400 mb-6">{loadingStatus || 'Analyzing pages and calculating payloads...'}</p>
          
          {typeof loadingProgress === 'number' && (
            <div className="max-w-md mx-auto">
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden mb-2">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all duration-200"
                  style={{ width: `${loadingProgress}%` }}
                />
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-400">{loadingProgress}%</span>
            </div>
          )}
        </div>
      ) : (
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Main Drop Area */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="sr-only"
            style={{ fontSize: '16px' }}
            tabIndex={-1}
            aria-hidden="true"
            onChange={handleFileInputChange}
          />
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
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
            className={`outline-none focus-visible:ring-2 focus-visible:ring-blue-400 cursor-pointer transition-all duration-200 rounded-2xl border-2 border-dashed p-10 md:p-14 text-center bg-slate-900/60 hover:bg-slate-900/90 ${
              isDragOver
                ? 'border-blue-500 bg-blue-950/20 shadow-lg shadow-blue-500/10 scale-[1.005]'
                : 'border-slate-800 hover:border-slate-700'
            }`}
          >

            <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 mx-auto flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
              <UploadCloud className="w-8 h-8" />
            </div>

            <h2 className="text-2xl font-bold text-white mb-2">
              Drop your PDF here, or <span className="text-blue-400 hover:underline">browse files</span>
            </h2>
            <p className="text-slate-400 text-sm max-w-md mx-auto mb-6">
              Optimized to reach 5.0 MB sharing limits. Scanned files, presentation slides, and enterprise reports.
            </p>

            <div className="inline-flex items-center gap-2 text-xs text-slate-400 border border-slate-800/80 bg-slate-950/60 px-3.5 py-1.5 rounded-lg">
              <Shield className="w-3.5 h-3.5 text-emerald-400" />
              <span>100% In-Browser Execution · Zero server uploads · Total confidentiality</span>
            </div>
          </div>

          {/* Quick Presets / Test Samples */}
          <div className="bg-slate-900/40 border border-slate-800/70 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3 text-xs text-slate-400">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Don&apos;t have a large PDF handy? Test with prebuilt samples:
              </span>
              <span>All samples are over 4.5 MB to test split recommendations</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {SAMPLE_PRESETS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => onSelectSample(sample.id)}
                  className="flex flex-col text-left p-3.5 rounded-lg bg-slate-950/50 hover:bg-slate-800/80 border border-slate-800/90 hover:border-slate-700 transition-all text-xs group"
                >
                  <div className="flex items-center justify-between w-full mb-1">
                    <span className="font-bold text-slate-200 group-hover:text-blue-400 transition-colors">
                      {sample.title}
                    </span>
                    <span className="font-mono tabular-nums text-amber-400 text-[11px] font-semibold">
                      {sample.approxSize}
                    </span>
                  </div>
                  <p className="text-slate-400 line-clamp-1 mb-2 text-[11px]">{sample.subtitle}</p>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mt-auto pt-1 border-t border-slate-800/60">
                    <span>{sample.pageCount} pages</span>
                    <span className="text-blue-400 group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                      Load & test <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
