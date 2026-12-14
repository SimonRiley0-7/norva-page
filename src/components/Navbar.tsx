import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 right-0 left-0 z-50 transition-all duration-300 ${scrolled ? 'px-3 py-2.5 sm:px-6 sm:py-3' : 'bg-transparent px-3 py-4 sm:px-6 sm:py-5'
        }`}
    >
      <div
        className={`mx-auto flex max-w-[1240px] items-center justify-between px-4 transition-all duration-300 sm:px-7 ${scrolled
          ? 'rounded-full border border-white/90 bg-white/85 py-2.5 shadow-[0_12px_32px_-8px_rgba(23,23,28,0.08),inset_0_1px_1px_rgba(255,255,255,1)] backdrop-blur-2xl'
          : 'py-1'
          }`}
      >
        {/* Norva Logo Lockup (logo.png only, no cactus) */}
        <a href="#" className="group flex shrink-0 items-center gap-2.5 select-none">
          <img
            src="/logo.png"
            alt="Norva logo"
            width={28}
            height={28}
            className="h-7 w-7 rounded-md object-contain transition-transform group-hover:scale-105"
          />
          <span className="text-[17px] font-semibold tracking-tight text-[#17171C]">
            Norva
          </span>
        </a>

        {/* Center Navigation */}
        <nav className="hidden items-center gap-8 text-[14px] font-medium text-[#5A5A66] md:flex">
          <a href="#how-it-works" className="transition-colors hover:text-[#17171C]">
            How it Works
          </a>
          <a href="#capabilities" className="transition-colors hover:text-[#17171C]">
            Features
          </a>
          <a href="#workflows" className="transition-colors hover:text-[#17171C]">
            Workflows
          </a>
          <a href="#faq" className="transition-colors hover:text-[#17171C]">
            FAQ
          </a>
        </nav>

        {/* Right CTA */}
        <div className="flex items-center gap-3">
          <a
            href="#beta-waitlist"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('beta-waitlist')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              setTimeout(() => document.getElementById('beta-email-input')?.focus(), 450);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#17171C] px-4 py-2 text-[13.5px] font-medium text-white transition-all hover:bg-black hover:shadow-lg hover:shadow-black/10"
          >
            Join Beta
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </header>
  );
}
