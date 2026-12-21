import React from 'react';
import { HelpCircle, Shield, Mail, Zap, FileSpreadsheet } from 'lucide-react';

export const FAQSection: React.FC = () => {
  const faqs = [
    {
      q: 'Why is the default target output size set to 5 MB?',
      a: '5 MB is the recognized sweet spot for modern document sharing. While some webmails allow larger payloads, enterprise email gateways (such as corporate Exchange/Outlook, government filters, and CRM systems) frequently bounce attachments over 5 MB. Additionally, files under 5 MB download instantly on mobile devices and preview smoothly without memory crashes.',
      icon: Mail,
    },
    {
      q: 'When should I choose splitting pages instead of heavy compression?',
      a: 'When your document contains fine print, legal clauses, high-density blueprints, or contracts where text sharpness is critical. Aggressively compressing beyond 70% can introduce fuzzy compression artifacts around characters. By splitting into 2 or 3 parts (each <= 5 MB), you preserve 100% crisp original vector sharpness and zero degradation.',
      icon: FileSpreadsheet,
    },
    {
      q: 'Are my uploaded documents safe and confidential?',
      a: 'Absolutely. DocShrink operates 100% client-side inside your browser. Your documents, pages, and data never leave your computer and are never transmitted to any external server or third-party cloud.',
      icon: Shield,
    },
    {
      q: 'How does the automatic size-based split calculate boundaries?',
      a: 'The engine evaluates total page volume against your target size limit (e.g. 5.0 MB) with an 88% safety margin. It then groups consecutive pages into balanced parts (e.g. Pages 1–5 in Part 1, Pages 6–10 in Part 2) and packages them for individual download or as a unified ZIP archive.',
      icon: Zap,
    },
  ];

  return (
    <section id="target-5mb" className="max-w-4xl mx-auto pt-12 pb-8 space-y-8">
      <div className="border-t border-slate-800/80 pt-10">
        <div className="mb-8">
          <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-blue-400" />
            Document Compression & 5 MB Sharing Rules
          </h2>
          <p className="text-xs text-slate-400">
            Everything you need to know about size thresholds, privacy, and page splitting
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {faqs.map((faq, idx) => {
            const Icon = faq.icon;
            return (
              <div
                key={idx}
                className="bg-slate-900/50 border border-slate-800/70 rounded-xl p-5 hover:border-slate-700/80 transition-colors space-y-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-200">
                    {faq.q}
                  </h3>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed pl-9">
                  {faq.a}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
