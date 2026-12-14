export function Footer() {
  return (
    <footer className="relative z-10 border-t border-black/[0.06] bg-white/60 py-12 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-6 px-6 sm:flex-row sm:items-center md:px-10">
        <div>
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="Norva" className="h-6 w-6 rounded-md object-contain" />
            <span className="text-[15px] font-semibold tracking-tight text-[#17171C]">
              Norva
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#8E8E98]">
            Authentic customer discovery, human Q&amp;A engagement, and real waitlist &amp; app
            download tracking.
          </p>
          <p className="mt-2 text-[11.5px] text-[#8E8E98]">
            © {new Date().getFullYear()} Norva. All rights reserved. ·{' '}
            <a href="mailto:hello@meetnorva.com" className="text-[#5A5A66] hover:text-[#17171C]">
              hello@meetnorva.com
            </a>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#5A5A66]">
          <a href="#how-it-works" className="hover:text-[#17171C]">
            How it Works
          </a>
          <a href="#capabilities" className="hover:text-[#17171C]">
            Features
          </a>
          <a href="#safety" className="hover:text-[#17171C]">
            Safety
          </a>
          <a href="#faq" className="hover:text-[#17171C]">
            FAQ
          </a>
          <a href="#beta-waitlist" className="hover:text-[#17171C]">
            Join Beta
          </a>
        </div>
      </div>
    </footer>
  );
}
