/**
 * DocShrink Client-Side Diagnostic Logger
 * Captures events, errors, screen metrics, and document processing steps
 * to enable instant debugging in mobile and iframe environments.
 */

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error';
  category: string;
  message: string;
  data?: any;
}

class Logger {
  private logs: LogEntry[] = [];
  private listeners: ((logs: LogEntry[]) => void)[] = [];
  private maxLogs = 200;

  constructor() {
    this.initGlobalListeners();
    this.logSystemInfo();
  }

  private initGlobalListeners() {
    if (typeof window === 'undefined') return;

    // Capture uncaught window errors
    window.addEventListener('error', (event) => {
      this.error('WindowError', event.message, {
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        error: event.error ? String(event.error.stack || event.error) : undefined,
      });
    });

    // Capture unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      this.error('UnhandledRejection', String(event.reason?.message || event.reason), {
        stack: event.reason?.stack,
      });
    });

    // Expose on window for direct devtools inspection
    (window as any).__DOCSHRINK_LOGS__ = this;
  }

  public logSystemInfo() {
    if (typeof window === 'undefined') return;
    const nav = window.navigator as any;
    const screenInfo = {
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      outerWidth: window.outerWidth,
      outerHeight: window.outerHeight,
      devicePixelRatio: window.devicePixelRatio,
      screenOrientation: window.screen?.orientation?.type || 'unknown',
      userAgent: nav.userAgent,
      memory: nav.deviceMemory ? `${nav.deviceMemory} GB` : 'unknown',
      touchSupport: 'ontouchstart' in window || nav.maxTouchPoints > 0,
    };

    this.info('System', 'DocShrink initialized', screenInfo);
  }

  private addEntry(level: 'info' | 'warn' | 'error', category: string, message: string, data?: any) {
    const entry: LogEntry = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleTimeString('he-IL', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        fractionalSecondDigits: 3,
      }),
      level,
      category,
      message,
      data: data ? this.sanitizeData(data) : undefined,
    };

    this.logs.unshift(entry);
    if (this.logs.length > this.maxLogs) {
      this.logs.pop();
    }

    // Console output for standard inspector
    const prefix = `[DocShrink:${category}]`;
    if (level === 'error') {
      console.error(prefix, message, data || '');
    } else if (level === 'warn') {
      console.warn(prefix, message, data || '');
    } else {
      console.log(prefix, message, data || '');
    }

    this.notify();
  }

  private sanitizeData(data: any): any {
    try {
      if (typeof data === 'string' || typeof data === 'number' || typeof data === 'boolean') {
        return data;
      }
      if (data instanceof Error) {
        return { message: data.message, stack: data.stack };
      }
      return JSON.parse(JSON.stringify(data));
    } catch {
      return String(data);
    }
  }

  public info(category: string, message: string, data?: any) {
    this.addEntry('info', category, message, data);
  }

  public warn(category: string, message: string, data?: any) {
    this.addEntry('warn', category, message, data);
  }

  public error(category: string, message: string, data?: any) {
    this.addEntry('error', category, message, data);
  }

  public getLogs(): LogEntry[] {
    return [...this.logs];
  }

  public clear() {
    this.logs = [];
    this.notify();
    this.logSystemInfo();
  }

  public subscribe(listener: (logs: LogEntry[]) => void): () => void {
    this.listeners.push(listener);
    listener(this.getLogs());
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    const current = this.getLogs();
    this.listeners.forEach((l) => l(current));
  }
}

export const logger = new Logger();
