import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, HelpCircle } from 'lucide-react';

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState(0);

  const faqs = [
    {
      q: 'How does Norva sound like me instead of ChatGPT?',
      a: 'Norva learns your natural writing style—sentence length, lowercase vs. standard casing, contractions, and how you open replies—from your existing Reddit comments, WhatsApp chat export, or X archive. It also strips out robotic AI phrases and formatting automatically.',
    },
    {
      q: 'Will Norva get my Reddit, X, or LinkedIn account banned?',
      a: 'No. Norva never sends bulk spam or automated cold DMs. It checks community rules before drafting, skips links where self-promotion isn’t allowed, and spaces replies out naturally across the day with a strict daily cap.',
    },
    {
      q: 'Do I stay in control of what gets posted?',
      a: 'Yes. Every drafted reply appears in your 1-Click Approval Queue alongside the original post and community rules. You can approve, edit, regenerate, or skip any reply—and Norva learns your preferences every time you edit a draft.',
    },
    {
      q: 'How does Norva track waitlist signups and app downloads?',
      a: 'When you choose Waitlist Signups or App Downloads as your goal, Norva tracks real signups and macOS (.dmg) / Windows (.exe) downloads back to the exact campaign and social thread that drove them.',
    },
    {
      q: 'What platforms and campaign durations are supported?',
      a: 'You can promote on Reddit, X, and LinkedIn and choose campaign durations of 3, 7, 14, or 30 days with Conservative or Standard daily pacing.',
    },
  ];

  return (
    <section
      id="faq"
      className="relative border-t border-[#E8E6E1]/70 bg-[#FAF9F7] py-20 md:py-28"
    >
      <div className="mx-auto max-w-[1000px] px-6 md:px-10">
        <div className="mx-auto mb-14 max-w-[640px] text-center">
          <div className="liquid-glass-pill mb-3.5 inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11.5px] font-semibold tracking-wide text-[#7B5CF0] uppercase shadow-2xs">
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Frequently Asked Questions</span>
          </div>
          <h2 className="mb-4 text-[34px] leading-[1.08] font-medium tracking-tight text-[#111116] sm:text-[42px]">
            Everything you need to know.
          </h2>
          <p className="text-[16px] leading-relaxed text-[#5A5A66]">
            Clear answers about how Norva learns how you talk from messages, respects communities, and tracks real growth.
          </p>
        </div>

        <div className="space-y-3.5">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={faq.q}
                className="overflow-hidden rounded-[22px] text-left transition-all duration-200"
                style={{
                  background: isOpen
                    ? 'linear-gradient(155deg, rgba(255, 255, 255, 0.95) 0%, rgba(248, 246, 254, 0.75) 100%)'
                    : 'rgba(255, 255, 255, 0.70)',
                  backdropFilter: 'blur(16px)',
                  WebkitBackdropFilter: 'blur(16px)',
                  border: isOpen
                    ? '1.5px solid rgba(123, 92, 240, 0.35)'
                    : '1px solid rgba(255, 255, 255, 0.90)',
                  boxShadow: isOpen
                    ? '0 12px 30px -8px rgba(123, 92, 240, 0.08), inset 0 1px 1px 0 rgba(255, 255, 255, 1)'
                    : '0 2px 8px -2px rgba(0, 0, 0, 0.03)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-5"
                >
                  <span className="text-[15px] leading-snug font-medium tracking-tight text-[#111116] sm:text-[17px]">
                    {faq.q}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#7B5CF0] transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                    >
                      <div className="px-5 pb-5 text-[14.5px] leading-relaxed text-[#5A5A66] sm:px-6">
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
