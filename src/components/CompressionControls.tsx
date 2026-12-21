import React, { useState } from 'react';
import { Sliders, Sparkles, Scissors, Zap, Shield, HelpCircle, Layers } from 'lucide-react';
import type { CompressionPreset, CompressionSettings } from '../types/pdf';
import { formatBytes } from '../utils/pdfEngine';

interface CompressionControlsProps {
  settings: CompressionSettings;
  onChangeSettings: (settings: CompressionSettings) => void;
  onCompress: () => void;
  onOpenSplitter: () => void;
  isProcessing: boolean;
  fileSize: number;
  pageCount: number;
}

export const CompressionControls: React.FC<CompressionControlsProps> = ({
  settings,
  onChangeSettings,
  onCompress,
  onOpenSplitter,
  isProcessing,
  fileSize,
  pageCount,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const presets: { id: CompressionPreset; name: string; desc: string; icon: any }[] = [
    {
      id: 'balanced',
      name: 'Balanced',
      desc: 'Recommended for standard reports & slide decks. Retains crisp text.',
      icon: Sparkles,
    },
    {
      id: 'strong',
      name: 'Strong',
      desc: 'Deeper compression for image-heavy documents needing fast sharing.',
      icon: Zap,
    },
    {
      id: 'extreme',
      name: 'Extreme',
      desc: 'Maximum size reduction for large scanned volumes.',
      icon: Layers,
    },
    {
      id: 'lossless',
      name: 'Lossless Cleanup',
      desc: 'Object stream optimization & metadata purge without raster recompression.',
      icon: Shield,
    },
  ];

  const targetPresets = [2.5, 4.5, 5.0, 10.0];

  const handleTargetChange = (val: number) => {
    onChangeSettings({
      ...settings,
      targetSizeMB: Math.max(0.5, Math.min(100, Math.round(val * 10) / 10)),
    });
  };

  const handleStepTarget = (delta: number) => {
    handleTargetChange(settings.targetSizeMB + delta);
  };

  const handlePresetChange = (preset: CompressionPreset) => {
    let quality = 0.65;
    let dpiScale = 1.15;

    if (preset === 'strong') {
      quality = 0.52;
      dpiScale = 0.95;
    } else if (preset === 'extreme') {
      quality = 0.38;
      dpiScale = 0.78;
    } else if (preset === 'lossless') {
      quality = 0.85;
      dpiScale = 1.0;
    }

    onChangeSettings({
      ...settings,
      preset,
      quality,
      dpiScale,
    });
  };

  const targetBytes = settings.targetSizeMB * 1024 * 1024;
  const isOverTarget = fileSize > targetBytes;

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 md:p-6 shadow-xl space-y-6">
      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-blue-400" />
            Compression & Target Settings
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Set your target output threshold and compression profile
          </p>
        </div>

        {/* Current Size vs Target Gauge */}
        <div className="flex items-center gap-3 text-xs">
          <div className="text-slate-400">
            Source:{' '}
            <span className="font-mono tabular-nums text-slate-200 font-semibold">
              {formatBytes(fileSize)}
            </span>
          </div>
          <span className="text-slate-400">/</span>
          <div className="text-slate-400">
            Target:{' '}
            <span className={`font-mono tabular-nums font-semibold ${isOverTarget ? 'text-amber-400' : 'text-emerald-400'}`}>
              {settings.targetSizeMB} MB
            </span>
          </div>
        </div>
      </div>

      {/* Grayscale Smart Suggestion Banner */}
      <div className={`p-3.5 rounded-xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
        settings.grayscale
          ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
          : 'bg-slate-950/80 border-slate-700/80 text-slate-300'
      }`}>
        <div className="flex items-start gap-3">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
            settings.grayscale
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              : 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
          }`}>
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white">
                Smart Suggestion: Grayscale / Black & White
              </span>
              <span className="text-[10px] px-1.5 py-0.2 rounded font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Smaller file
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
              Converting this document to Monochrome/Grayscale dramatically shrinks background artifacts while keeping handwriting, diagrams, and delicate math equations 100% crisp.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onChangeSettings({ ...settings, grayscale: !settings.grayscale })}
          className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 touch-manipulation ${
            settings.grayscale
              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
          }`}
        >
          <span>{settings.grayscale ? '✓ Grayscale Active' : 'Enable Grayscale (B&W)'}</span>
        </button>
      </div>
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <span>Target Output Size</span>
            <span className="text-[11px] text-amber-400 font-normal">
              (Default: 4.5 MB Safe Zone for 5MB student limits)
            </span>
          </label>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            {settings.targetSizeMB} MB
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {targetPresets.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => handleTargetChange(size)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                settings.targetSizeMB === size
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20 border border-blue-500'
                  : 'bg-slate-800/90 text-slate-300 hover:bg-slate-800 border border-slate-700/70 hover:text-white'
              }`}
            >
              {size === 4.5 ? '4.5 MB (Safe Zone)' : `${size} MB`}
            </button>
          ))}

          {/* Stepper with - and + */}
          <div className="flex items-center gap-1 ml-auto bg-slate-950 border border-slate-700 rounded-lg p-1">
            <button
              type="button"
              onClick={() => handleStepTarget(-0.5)}
              className="w-7 h-7 rounded bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 flex items-center justify-center text-xs"
              title="Decrease by 0.5 MB"
            >
              -
            </button>
            <input
              type="number"
              aria-label="Target size in MB"
              step="0.5"
              min="0.5"
              max="100"
              value={settings.targetSizeMB}
              onChange={(e) => handleTargetChange(parseFloat(e.target.value) || 4.5)}
              className="w-16 bg-transparent text-slate-200 text-xs px-1 text-center font-mono tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded"
            />
            <span className="text-[11px] text-slate-400 pr-1">MB</span>
            <button
              type="button"
              onClick={() => handleStepTarget(0.5)}
              className="w-7 h-7 rounded bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 flex items-center justify-center text-xs"
              title="Increase by 0.5 MB"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Compression Profiles */}
      <div className="space-y-2.5">
        <label className="text-xs font-semibold text-slate-300 block">
          Compression Profile
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {presets.map((preset) => {
            const Icon = preset.icon;
            const isSelected = settings.preset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handlePresetChange(preset.id)}
                className={`text-left p-3 rounded-lg border transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'border-blue-500 bg-blue-950/30 text-white shadow-sm shadow-blue-500/10'
                    : 'border-slate-800 bg-slate-950/40 hover:bg-slate-800/50 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5 mb-1">
                    <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-blue-400' : 'text-slate-400'}`} />
                    <span className="font-semibold text-xs text-slate-200">
                      {preset.name}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-tight">
                    {preset.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Advanced Toggles */}
      <div>
        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1 transition-colors"
        >
          <span>{showAdvanced ? 'Hide fine-tuning options' : 'Show fine-tuning options (Grayscale, DPI, Quality)'}</span>
        </button>

        {showAdvanced && (
          <div className="mt-3 p-4 bg-slate-950/60 border border-slate-800/90 rounded-lg space-y-4 text-xs">
            {/* Quality Slider */}
            {settings.preset !== 'lossless' && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-slate-400">
                  <span>JPEG Re-encoding Quality:</span>
                  <span className="font-mono tabular-nums text-slate-200">
                    {Math.round(settings.quality * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="JPEG quality"
                  min="0.2"
                  max="0.9"
                  step="0.05"
                  value={settings.quality}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      quality: parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-blue-500 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            )}

            {/* Checkbox Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={settings.grayscale}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      grayscale: e.target.checked,
                    })
                  }
                  className="rounded border-slate-700 bg-slate-900 text-blue-500 focus:ring-0 w-3.5 h-3.5"
                />
                <span>Convert to Monochrome/Grayscale (Extra ~30% size reduction)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={settings.cleanMetadata}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      cleanMetadata: e.target.checked,
                    })
                  }
                  className="rounded border-slate-700 bg-slate-900 text-blue-500 focus:ring-0 w-3.5 h-3.5"
                />
                <span>Strip Embedded Metadata & Producer Info</span>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Primary Actions Row */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
        <div className="text-xs text-slate-400 flex items-center gap-2">
          <span>{pageCount} total pages detected</span>
          <span className="text-slate-400">·</span>
          <span>Targeting $\le$ {settings.targetSizeMB} MB</span>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={onOpenSplitter}
            className="w-full sm:w-auto px-4 py-2.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            <Scissors className="w-4 h-4 text-slate-400" />
            <span>Split Document Instead</span>
          </button>

          <button
            type="button"
            disabled={isProcessing}
            onClick={onCompress}
            className="w-full sm:w-auto px-6 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800/60 disabled:cursor-not-allowed rounded-lg transition-all shadow-md shadow-blue-600/25 flex items-center justify-center gap-2"
          >
            <Zap className="w-4 h-4 fill-current" />
            <span>{isProcessing ? 'Compressing PDF...' : `Compress to ≤ ${settings.targetSizeMB} MB`}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
