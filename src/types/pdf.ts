export interface PageInfo {
  pageIndex: number;
  pageNumber: number;
  width: number;
  height: number;
  aspectRatio: number;
  thumbnailUrl: string;
}

export interface PDFDocumentInfo {
  id: string;
  fileName: string;
  fileSize: number; // in bytes
  pageCount: number;
  pages: PageInfo[];
  rawBytes: Uint8Array;
}

export type CompressionPreset = 'balanced' | 'strong' | 'extreme' | 'lossless';

export interface CompressionSettings {
  targetSizeMB: number; // default 5.0
  preset: CompressionPreset;
  quality: number; // 0.2 - 0.95
  dpiScale: number; // 0.6 - 1.5
  grayscale: boolean;
  cleanMetadata: boolean;
}

export interface CompressionResult {
  compressedBytes: Uint8Array;
  originalSize: number;
  compressedSize: number;
  ratio: number;
  savedBytes: number;
  savedPercent: number;
  exceedsTarget: boolean;
  targetSizeMB: number;
  suggestedPartsCount: number;
  processingTimeMs: number;
  downloadUrl: string;
  fileName: string;
}

export interface SplitPart {
  partIndex: number;
  name: string;
  startPage: number;
  endPage: number;
  pageCount: number;
  estimatedBytes: number;
  actualBytes?: Uint8Array;
  downloadUrl?: string;
}

export type SplitMode = 'size-limit' | 'every-n' | 'custom-range' | 'single-pages';
