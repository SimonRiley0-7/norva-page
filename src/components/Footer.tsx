interface FooterProps {
  onNavigate: (to: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const handleLink = (e: React.MouseEvent, to: string) => {
    e.preventDefault();
    onNavigate(to);
  };

  return (
    <footer className="relative z-10 border-t border-black/[0.06] bg-white/60 py-12 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-6 px-6 sm:flex-row sm:items-center md:px-10">
        <div>
          <a
            href="/"
            onClick={(e) => handleLink(e, '/')}
            className="inline-flex items-center gap-2.5"
          >
            <img src="/logo.png" alt="Norva" className="h-6 w-6 rounded-md object-contain" />
            <span className="text-[15px] font-semibold tracking-tight text-[#17171C]">Norva</span>
          </a>
          <p className="mt-1.5 text-xs text-[#8E8E98]">
            From conversation to customers. Built for early-stage founders.
          </p>
          <p className="mt-2 text-[11.5px] text-[#8E8E98]">
            © 2026 Norva ·{' '}
            <a href="mailto:hello@meetnorva.com" className="text-[#5A5A66] hover:text-[#17171C]">
              hello@meetnorva.com
            </a>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#5A5A66]">
          <a href="/#how-it-works" onClick={(e) => handleLink(e, '/#how-it-works')} className="hover:text-[#17171C]">
            How it Works
          </a>
          <a href="/#capabilities" onClick={(e) => handleLink(e, '/#capabilities')} className="hover:text-[#17171C]">
            Features
          </a>
          <a href="/examples" onClick={(e) => handleLink(e, '/examples')} className="hover:text-[#17171C]">
            Examples
          </a>
          <a href="/pricing" onClick={(e) => handleLink(e, '/pricing')} className="hover:text-[#17171C]">
            Pricing
          </a>
          <a href="/contact" onClick={(e) => handleLink(e, '/contact')} className="hover:text-[#17171C]">
            Contact
          </a>
          <a href="/privacy" onClick={(e) => handleLink(e, '/privacy')} className="hover:text-[#17171C]">
            Privacy
          </a>
          <a href="/terms" onClick={(e) => handleLink(e, '/terms')} className="hover:text-[#17171C]">
            Terms
          </a>
        </div>
      </div>
    </footer>
  );
}
