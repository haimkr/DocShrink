import React, { useState, useEffect } from 'react';
import {
  Terminal,
  X,
  Copy,
  Check,
  Trash2,
  AlertTriangle,
  Info,
  Bug,
  Smartphone,
  RefreshCw,
} from 'lucide-react';
import { logger, type LogEntry } from '../utils/logger';

import { useDialog } from '../utils/useDialog';
interface DebugLogsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isHebrew?: boolean;
}

export const DebugLogsModal: React.FC<DebugLogsModalProps> = ({
  isOpen,
  onClose,
  isHebrew = true,
}) => {
  const dialogRef = useDialog<HTMLDivElement>(isOpen, onClose);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [filter, setFilter] = useState<'all' | 'error' | 'info'>('all');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const unsubscribe = logger.subscribe((newLogs) => {
      setLogs(newLogs);
    });
    return unsubscribe;
  }, [isOpen]);

  if (!isOpen) return null;

  const filteredLogs = logs.filter((log) => {
    if (filter === 'error') return log.level === 'error' || log.level === 'warn';
    if (filter === 'info') return log.level === 'info';
    return true;
  });

  const handleCopy = () => {
    const report = {
      exportedAt: new Date().toISOString(),
      viewport: {
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
        devicePixelRatio: window.devicePixelRatio,
      },
      logs,
    };
    navigator.clipboard.writeText(JSON.stringify(report, null, 2)).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleClear = () => {
    logger.clear();
  };

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={isHebrew ? 'יומן שגיאות ודיבוג' : 'Diagnostic logs'}
      className="outline-none fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm"
      dir={isHebrew ? 'rtl' : 'ltr'}
    >
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-400 flex items-center justify-center">
              <Terminal className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                <span>{isHebrew ? 'יומן מערכת ודיבוג' : 'System Logs & Diagnostics'}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 font-mono">
                  {logs.length}
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">
                {isHebrew
                  ? 'פירוט אירועים בזמן אמת לאיתור שגיאות ובעיות תצוגה'
                  : 'Real-time diagnostic events and screen metrics'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isHebrew ? 'סגור' : 'Close'}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors touch-manipulation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Device & Viewport Info Banner */}
        <div className="px-4 py-2 bg-slate-950 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 font-mono">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 text-slate-300">
              <Smartphone className="w-3.5 h-3.5 text-blue-400" />
              <span>מסך: {window.innerWidth}×{window.innerHeight}</span>
            </span>
            <span>DPR: {window.devicePixelRatio}</span>
            <span>זום: 100% נעול</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopy}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded flex items-center gap-1 transition-colors text-[11px]"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? (isHebrew ? 'הועתק!' : 'Copied!') : (isHebrew ? 'העתק לוג' : 'Copy')}</span>
            </button>

            <button
              type="button"
              onClick={handleClear}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-rose-300 rounded flex items-center gap-1 transition-colors text-[11px]"
              title={isHebrew ? 'נקה לוג' : 'Clear'}
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="px-4 py-2 border-b border-slate-800 flex items-center gap-2 bg-slate-900/60">
          <span className="text-xs text-slate-400 font-medium">
            {isHebrew ? 'סינון:' : 'Filter:'}
          </span>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-2.5 py-1 text-xs rounded-md transition-colors ${
              filter === 'all'
                ? 'bg-blue-600 text-white font-bold'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {isHebrew ? 'הכל' : 'All'} ({logs.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('error')}
            className={`px-2.5 py-1 text-xs rounded-md transition-colors flex items-center gap-1 ${
              filter === 'error'
                ? 'bg-rose-600 text-white font-bold'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <AlertTriangle className="w-3 h-3 text-rose-300" />
            <span>{isHebrew ? 'שגיאות' : 'Errors'} ({logs.filter((l) => l.level !== 'info').length})</span>
          </button>
          <button
            type="button"
            onClick={() => setFilter('info')}
            className={`px-2.5 py-1 text-xs rounded-md transition-colors ${
              filter === 'info'
                ? 'bg-blue-600 text-white font-bold'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {isHebrew ? 'מידע' : 'Info'} ({logs.filter((l) => l.level === 'info').length})
          </button>
        </div>

        {/* Log Entries Container */}
        <div tabIndex={0} className="flex-1 overflow-y-auto p-4 space-y-2 font-mono text-xs max-h-[55vh]" dir="ltr">
          {filteredLogs.length === 0 ? (
            <div className="text-center py-10 text-slate-400 font-sans">
              <Bug className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p>{isHebrew ? 'אין רשומות לוג להצגה' : 'No logs recorded'}</p>
            </div>
          ) : (
            filteredLogs.map((entry) => (
              <div
                key={entry.id}
                className={`p-2.5 rounded-lg border ${
                  entry.level === 'error'
                    ? 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                    : entry.level === 'warn'
                    ? 'bg-amber-950/40 border-amber-500/40 text-amber-200'
                    : 'bg-slate-950 border-slate-800 text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] mb-1 opacity-70">
                  <div className="flex items-center gap-1.5 font-bold">
                    <span className="uppercase text-[10px] px-1 py-0.2 rounded bg-slate-800">
                      {entry.level}
                    </span>
                    <span>[{entry.category}]</span>
                  </div>
                  <span className="tabular-nums">{entry.timestamp}</span>
                </div>

                <div className="break-all font-sans text-xs">{entry.message}</div>

                {entry.data && (
                  <pre tabIndex={0} className="mt-1.5 p-1.5 bg-black/40 rounded text-[10px] text-slate-400 overflow-x-auto whitespace-pre-wrap max-h-36">
                    {typeof entry.data === 'string'
                      ? entry.data
                      : JSON.stringify(entry.data, null, 2)}
                  </pre>
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-slate-800 bg-slate-950 flex items-center justify-between text-xs text-slate-400">
          <span>{isHebrew ? 'DocShrink Engine v1.2' : 'DocShrink Engine v1.2'}</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium transition-colors"
          >
            {isHebrew ? 'סגור' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
