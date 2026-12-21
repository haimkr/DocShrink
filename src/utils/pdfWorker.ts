import './polyfills';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;
}

// Absolute, because pdf.js fetches it from inside the worker, which lives in another folder.
export const CMAP_URL = new URL('cmaps/', document.baseURI).href;

export { pdfjsLib };
