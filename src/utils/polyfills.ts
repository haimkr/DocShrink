/**
 * Essential browser polyfills for PDF processing libraries (pdfjs-dist v4/v6)
 * Fixes fatal runtime exceptions in Safari, mobile WebViews, and older Chromium:
 * - "TypeError: hashOriginal.toHex is not a function"
 * - "TypeError: Promise.try is not a function"
 */

if (typeof Promise !== 'undefined' && typeof (Promise as any).try !== 'function') {
  (Promise as any).try = function<T>(
    fn: (...args: any[]) => T | PromiseLike<T>,
    ...args: any[]
  ): Promise<T> {
    return new Promise((resolve) => resolve(fn(...args)));
  };
}

if (typeof Uint8Array !== 'undefined' && typeof (Uint8Array.prototype as any).toHex !== 'function') {
  (Uint8Array.prototype as any).toHex = function(): string {
    let hex = '';
    for (let i = 0; i < this.length; i++) {
      hex += this[i].toString(16).padStart(2, '0');
    }
    return hex;
  };
}

export {};
