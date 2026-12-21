import React from 'react';
import {
  X,
  HelpCircle,
  UploadCloud,
  Zap,
  Scissors,
  Download,
  ShieldCheck,
  CheckCircle2,
  ChevronLeft,
  Smartphone,
  Laptop,
} from 'lucide-react';

import { useDialog } from '../utils/useDialog';
interface HowItWorksModalProps {
  isOpen: boolean;
  onClose: () => void;
  isHebrew?: boolean;
}

export const HowItWorksModal: React.FC<HowItWorksModalProps> = ({
  isOpen,
  onClose,
  isHebrew = true,
}) => {
  const dialogRef = useDialog<HTMLDivElement>(isOpen, onClose);
  if (!isOpen) return null;

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={isHebrew ? 'איך זה עובד?' : 'How it works'}
      className="outline-none fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div
        className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col my-auto max-h-[90vh]"
        dir={isHebrew ? 'rtl' : 'ltr'}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0">
              <HelpCircle className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {isHebrew ? 'איך זה עובד? מדריך פשוט לתלמידים ולמורים' : 'How DocShrink Works - Simple Guide'}
              </h2>
              <p className="text-xs text-slate-400">
                {isHebrew
                  ? 'הסבר קצר על צמצום קבצים, יעד ה-4.5 מגה, ופיצול עמודים'
                  : 'Quick explanation of compression, the 4.5MB safe zone, and splitting'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isHebrew ? 'סגור' : 'Close'}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center touch-manipulation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div tabIndex={0} className="p-5 sm:p-6 overflow-y-auto space-y-5 text-slate-300 text-xs sm:text-sm leading-relaxed">
          {/* Step 1 */}
          <div className="flex items-start gap-3 bg-slate-950/50 border border-slate-800/80 rounded-xl p-3.5 sm:p-4">
            <div className="w-8 h-8 rounded-lg bg-blue-600/20 text-blue-400 font-bold flex items-center justify-center shrink-0 mt-0.5">
              1
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-white text-sm">
                {isHebrew ? 'מעלים את קובץ ה-PDF' : 'Upload your PDF'}
              </h3>
              <p className="text-slate-400 text-xs">
                {isHebrew
                  ? 'גוררים קובץ מהמחשב או לוחצים לבחירת קובץ מהטלפון (שיעורי בית, סיכומים, מצגות, דוחות או סריקות). לא צריך להירשם ואין צורך בהתקנה.'
                  : 'Drag & drop from computer or tap to browse from phone (homework, summaries, slides, scans). No signup required.'}
              </p>
            </div>
          </div>

          {/* Step 2: The 4.5MB Safe Zone Rule */}
          <div className="flex items-start gap-3 bg-slate-950/50 border border-amber-500/25 rounded-xl p-3.5 sm:p-4">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 font-bold flex items-center justify-center shrink-0 mt-0.5">
              2
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-amber-200 text-sm">
                {isHebrew ? 'למה יעד ברירת המחדל הוא 4.5 מגה (Safe Zone)?' : 'Why the 4.5 MB Safe Zone default?'}
              </h3>
              <p className="text-slate-400 text-xs">
                {isHebrew
                  ? 'מערכות בתי ספר (גוגל קלאסרום, משוב, טימס, משרד החינוך) וג׳ימייל מגבילות קבצים סביב 5 מגה. הגדרנו יעד בטוח של 4.5 מגה כדי להשאיר מרווח ביטחון כך שהקובץ תמיד יישלח בהצלחה ללא חסימות. ניתן לשנות את היעד בכל עת בעזרת כפתורי הפלוס והמינוס (+ / -).'
                  : 'School portals (Classroom, Teams) and emails reject files over 5 MB. We set a 4.5 MB default to give a safe buffer so uploads never bounce. You can adjust it with + / -.'}
              </p>
            </div>
          </div>

          {/* Step 3: Compress vs Split */}
          <div className="flex items-start gap-3 bg-slate-950/50 border border-slate-800/80 rounded-xl p-3.5 sm:p-4">
            <div className="w-8 h-8 rounded-lg bg-blue-600/20 text-blue-400 font-bold flex items-center justify-center shrink-0 mt-0.5">
              3
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-white text-sm">
                {isHebrew ? 'מתי כדאי "לדחוס" ומתי עדיף "לפצל לחלקים"?' : 'When to Compress vs. Split?'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                  <span className="font-semibold text-blue-300 block mb-0.5">
                    {isHebrew ? '⚡ דחיסה לקובץ אחד:' : '⚡ Compress to 1 file:'}
                  </span>
                  <span className="text-slate-400">
                    {isHebrew
                      ? 'כשרוצים לשמור את הכל כמסמך אחד יחיד ששוקל פחות מ-4.5 מגה.'
                      : 'Best when you need everything kept in a single document under 4.5 MB.'}
                  </span>
                </div>

                <div className="bg-slate-900 border border-amber-500/30 rounded-lg p-2.5">
                  <span className="font-semibold text-amber-300 block mb-0.5">
                    {isHebrew ? '✂️ פיצול לחלקים (מומלץ):' : '✂️ Split into parts (recommended):'}
                  </span>
                  <span className="text-slate-400">
                    {isHebrew
                      ? 'לקבצים כבדים או סרוקים: שומר על 100% איכות וטקסט חד לגמרי ללא טשטוש!'
                      : 'Best for large or scanned files: preserves 100% sharp vector text without blur.'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Step 4: Direct Downloads (No ZIP struggle) */}
          <div className="flex items-start gap-3 bg-slate-950/50 border border-emerald-500/25 rounded-xl p-3.5 sm:p-4">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center shrink-0 mt-0.5">
              4
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-emerald-200 text-sm">
                {isHebrew ? 'הורדה ישירה כקובצי PDF (בלי קבצי ZIP מסובכים!)' : 'Direct PDF Downloads (No ZIP struggles!)'}
              </h3>
              <p className="text-slate-400 text-xs">
                {isHebrew
                  ? 'בלחיצה אחת על "הורד את כל הקבצים ישירות למכשיר", הקבצים נשמרים ישירות כקובצי PDF מוכנים לשליחה בזה אחר זה. תלמידים לא צריכים לחלץ תיקיות זיפ דחוסות.'
                  : 'Clicking "Download all files directly" saves regular ready-to-send PDF files straight to your device one after another. No unzipping software needed.'}
              </p>
            </div>
          </div>

          {/* Step 5: Canva & Handwritten Math Support */}
          <div className="flex items-start gap-3 bg-slate-950/50 border border-blue-500/30 rounded-xl p-3.5 sm:p-4">
            <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 font-bold flex items-center justify-center shrink-0 mt-0.5">
              5
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-blue-200 text-sm">
                {isHebrew ? 'האם זה מתאים לקבצים מ-Canva ולנוסחאות מתמטיקה בכתב יד?' : 'Does it work for Canva outputs & handwritten math?'}
              </h3>
              <p className="text-slate-400 text-xs leading-relaxed">
                {isHebrew
                  ? 'כן, בהחלט! קבצים שנכתבו על גבי מסך (טאבלט/עט דיגיטלי ב-Canva או באפליקציות פתקים) מכילים קווי דיו דקים (שברים, חזקות, שורשים ופלוס/מינוס). המנוע שומר על חדות הכתב. ובמידה והקובץ כבד – שימוש באפשרות "פיצול לחלקים" משאיר 100% מאיכות הווקטורים המקורית של Canva ללא שום איבוד איכות!'
                  : 'Yes! Handwritten stylus notes from Canva and tablets contain thin ink strokes (fractions, exponents, radicals). The balanced compression preserves pen clarity, and the Split feature keeps 100% original vector sharpness without any blur!'}
              </p>
            </div>
          </div>

          {/* Privacy & Safety Note */}
          <div className="border border-slate-800 bg-slate-950/80 rounded-xl p-3.5 flex items-center gap-2.5 text-xs text-slate-400">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>
              {isHebrew
                ? 'פרטיות ובטיחות מלאה: כל הפעולות מתבצעות במכשיר שלך בלבד באמצעות הדפדפן. שום קובץ או מידע אינם מועלים לשום שרת.'
                : '100% Client Privacy: Everything is processed locally in your browser sandbox. No documents are ever uploaded to any cloud or server.'}
            </span>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/70 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors shadow-sm active:scale-95 touch-manipulation"
          >
            {isHebrew ? 'הבנתי, תודה!' : 'Got it, thanks!'}
          </button>
        </div>
      </div>
    </div>
  );
};
