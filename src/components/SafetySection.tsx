import { ShieldCheck, Sparkles, MessageSquare, UserCheck, Download } from 'lucide-react';
import { ExpandingCards, type CardItem } from './ui/expanding-cards';

const productCards: CardItem[] = [
  {
    id: 'voice-dna',
    title: 'Sounds Exactly Like You',
    description:
      'Norva studies your past Reddit comments, X posts, or pasted replies so every draft matches your natural tone, sentence length, and phrasing.',
    imgSrc:
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=80',
    icon: <Sparkles size={20} />,
    tag: 'How You Talk',
  },
  {
    id: 'qa-first',
    title: 'Answers Questions First',
    description:
      'Instead of dropping spammy links, Norva genuinely answers the person’s question in the thread first—only mentioning your product when it truly helps.',
    imgSrc:
      'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1400&q=80',
    icon: <MessageSquare size={20} />,
    tag: 'Helpful Q&A',
  },
  {
    id: 'tc-safe',
    title: 'Respects Every Community',
    description:
      'Checks subreddit rules before drafting, skips links where banned, spaces replies 90+ minutes apart, and caps daily volume so your accounts stay safe.',
    imgSrc:
      'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=1400&q=80',
    icon: <ShieldCheck size={20} />,
    tag: 'Account Safe',
  },
  {
    id: 'waitlist-growth',
    title: 'Real Waitlist Signups',
    description:
      'See exactly which Reddit thread, X reply, or LinkedIn post brought each real waitlist signup—no vanity impressions or guesswork.',
    imgSrc:
      'https://images.unsplash.com/photo-1635776062127-d379bfcba9f8?auto=format&fit=crop&w=1400&q=80',
    icon: <UserCheck size={20} />,
    tag: 'Waitlist Goal',
  },
  {
    id: 'follow-ups',
    title: 'Shares Your Link When Ready',
    description:
      'Norva drafts helpful replies first and only suggests sharing your SaaS waitlist link once the person responds with genuine interest.',
    imgSrc:
      'https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?auto=format&fit=crop&w=1400&q=80',
    icon: <Download size={20} />,
    tag: 'Natural Follow-Up',
  },
];

export function SafetySection() {
  return (
    <section
      id="safety"
      className="relative overflow-hidden border-t border-[#E8E6E1]/80 bg-[#FAF9F7] py-20 md:py-28"
    >
      <div className="pointer-events-none absolute top-1/4 left-1/4 h-[500px] w-[500px] rounded-full bg-gradient-to-tr from-[#7B5CF0]/12 via-[#38BDF8]/10 to-transparent blur-[120px]" />
      <div className="pointer-events-none absolute top-1/3 right-1/4 h-[500px] w-[500px] rounded-full bg-gradient-to-bl from-[#10B981]/12 via-[#7B5CF0]/8 to-transparent blur-[120px]" />

      <div className="relative z-10 mx-auto flex max-w-[1240px] flex-col items-center px-6 md:px-10">
        <div className="mb-12 max-w-[700px] text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/95 bg-white/90 px-3.5 py-1.5 font-mono text-[12px] tracking-wider text-[#7B5CF0] uppercase shadow-2xs backdrop-blur-xl">
            <Sparkles size={13} />
            <span>Why Norva</span>
          </div>
          <h2 className="mb-4 text-[34px] leading-[1.1] font-medium tracking-tight text-[#17171C] sm:text-[44px] md:text-[48px]">
            Built for{' '}
            <span className="font-serif font-normal text-[#7B5CF0] italic">authentic growth.</span>
          </h2>
          <p className="text-[16px] leading-relaxed text-[#5A5A66] sm:text-[17px]">
            Your reputation matters. Norva helps you show up in the right conversations, sound like
            yourself, and measure real signups and downloads.
          </p>
        </div>

        <div className="flex w-full justify-center">
          <ExpandingCards items={productCards} defaultActiveIndex={0} />
        </div>
      </div>
    </section>
  );
}
