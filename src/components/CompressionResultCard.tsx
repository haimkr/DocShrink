import React from 'react';
import {
  Download,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Scissors,
  FileCheck,
  RefreshCw,
  Clock,
  Sparkles,
} from 'lucide-react';
import type { CompressionResult } from '../types/pdf';
import { formatBytes } from '../utils/pdfEngine';

interface CompressionResultCardProps {
  result: CompressionResult;
  onReset: () => void;
  onOpenSplitter: () => void;
  onAutoSplit: () => void;
}

export const CompressionResultCard: React.FC<CompressionResultCardProps> = ({
  result,
  onReset,
  onOpenSplitter,
  onAutoSplit,
}) => {
  const targetBytes = result.targetSizeMB * 1024 * 1024;
  const isOverTarget = result.compressedSize > targetBytes;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8 shadow-2xl space-y-6">
      {/* Result Status Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="flex items-center gap-3.5">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
              isOverTarget
                ? 'bg-amber-500/15 border border-amber-500/30 text-amber-400'
                : 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400'
            }`}
          >
            {isOverTarget ? (
              <AlertTriangle className="w-6 h-6" />
            ) : (
              <CheckCircle2 className="w-6 h-6" />
            )}
          </div>
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              {isOverTarget
                ? 'Compression Finished — Exceeds 5.0 MB Target'
                : 'Compression Succeeded! Ready for Sharing'}
            </h3>
            <p className="text-xs text-slate-400">
              {isOverTarget
                ? `Result is ${formatBytes(result.compressedSize)}. To guarantee delivery through strict email filters, splitting is advised.`
                : `Output safely shrank to ${formatBytes(result.compressedSize)}, comfortably under your ${result.targetSizeMB} MB target.`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400 font-mono tabular-nums self-end sm:self-center">
          <Clock className="w-3.5 h-3.5 text-slate-400" />
          <span>Processed in {(result.processingTimeMs / 1000).toFixed(1)}s</span>
        </div>
      </div>

      {/* Metrics Row: Before & After */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Original */}
        <div className="p-4 bg-slate-950/60 border border-slate-800/80 rounded-xl">
          <span className="text-[11px] font-semibold text-slate-400 block mb-1">
            ORIGINAL SIZE
          </span>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-300">
            {formatBytes(result.originalSize)}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">Uncompressed file</span>
        </div>

        {/* Compressed */}
        <div className="p-4 bg-slate-950/60 border border-slate-800/80 rounded-xl">
          <span className="text-[11px] font-semibold text-slate-400 block mb-1">
            COMPRESSED SIZE
          </span>
          <div
            className={`text-2xl font-bold font-mono tabular-nums ${
              isOverTarget ? 'text-amber-400' : 'text-emerald-400'
            }`}
          >
            {formatBytes(result.compressedSize)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
            <span>Target:</span>
            <span className="font-semibold text-slate-200">{result.targetSizeMB} MB</span>
            <span>·</span>
            {isOverTarget ? (
              <span className="text-amber-400 font-semibold">Exceeds target</span>
            ) : (
              <span className="text-emerald-400 font-semibold">Under target</span>
            )}
          </div>
        </div>

        {/* Reduction */}
        <div className="p-4 bg-slate-950/60 border border-slate-800/80 rounded-xl">
          <span className="text-[11px] font-semibold text-slate-400 block mb-1">
            SPACE REDUCTION
          </span>
          <div className="text-2xl font-bold font-mono tabular-nums text-blue-400">
            -{result.savedPercent}%
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">
            Saved {formatBytes(result.savedBytes)} of payload
          </span>
        </div>
      </div>

      {/* Split Suggestion Card if Over Target */}
      {isOverTarget && (
        <div className="p-5 bg-gradient-to-r from-amber-950/40 via-slate-950 to-amber-950/30 border border-amber-500/40 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
              <Scissors className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-sm text-amber-200">
                Recommended Action: Split into {result.suggestedPartsCount} Parts
              </div>
              <p className="text-xs text-slate-300 max-w-xl mt-0.5">
                The document remains over {result.targetSizeMB} MB. Splitting will yield {result.suggestedPartsCount} parts of approximately {formatBytes(Math.round(result.compressedSize / result.suggestedPartsCount))} each—ideal for email attachment limits without blurring graphics.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 self-end md:self-center">
            <button
              onClick={onOpenSplitter}
              className="px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap"
            >
              Configure Split
            </button>
            <button
              onClick={onAutoSplit}
              className="px-4 py-2 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 shadow-md shadow-amber-500/20"
            >
              <span>Auto-Split into {result.suggestedPartsCount} Parts</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Primary Actions */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-800">
        <button
          onClick={onReset}
          className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1.5 transition-colors order-2 sm:order-1"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Adjust settings or try another document</span>
        </button>

        <div className="flex items-center gap-3 w-full sm:w-auto order-1 sm:order-2">
          {/* Split button as alternative */}
          <button
            onClick={onOpenSplitter}
            className="w-full sm:w-auto px-4 py-2.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            <Scissors className="w-4 h-4 text-slate-400" />
            <span>Split Document</span>
          </button>

          {/* Download compressed PDF */}
          <a
            href={result.downloadUrl}
            download={result.fileName}
            className={`w-full sm:w-auto px-6 py-2.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 shadow-lg ${
              isOverTarget
                ? 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
                : 'bg-emerald-700 hover:bg-emerald-800 text-white shadow-emerald-500/20'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>Download Compressed PDF ({formatBytes(result.compressedSize)})</span>
          </a>
        </div>
      </div>
    </div>
  );
};
