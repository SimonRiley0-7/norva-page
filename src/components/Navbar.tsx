import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Menu, X } from 'lucide-react';
import { supabase } from '../lib/supabase';

const INSTAGRAM_ONLY = import.meta.env.VITE_INSTAGRAM_ONLY === 'true';

interface NavbarProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function Navbar({ currentPath, onNavigate }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const isAdminRoute = currentPath.startsWith('/admin');
  const isFounder =
    typeof window !== 'undefined' && localStorage.getItem('norva_is_founder') === '1';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const handleLink = (e: React.MouseEvent, to: string) => {
    e.preventDefault();
    setMobileOpen(false);
    onNavigate(to);
  };

  const navLinks = [
    { label: 'How it Works', href: '/#how-it-works' },
    { label: 'Features', href: '/#capabilities' },
    { label: 'Examples', href: '/examples' },
    { label: 'Pricing', href: '/pricing' },
    { label: 'FAQ', href: '/#faq' },
  ];

  return (
    <>
    <header
      className={`fixed top-0 right-0 left-0 z-50 transition-all duration-300 ${
        scrolled ? 'px-3 py-2.5 sm:px-6 sm:py-3' : 'bg-transparent px-3 py-3.5 sm:px-6 sm:py-5'
      }`}
    >
      <div
        className={`mx-auto flex max-w-[1240px] items-center justify-between px-4 transition-all duration-300 sm:px-7 ${
          scrolled || currentPath === '/login'
            ? 'rounded-full border border-white/90 bg-white/85 py-2.5 shadow-[0_12px_32px_-8px_rgba(23,23,28,0.08),inset_0_1px_1px_rgba(255,255,255,1)] backdrop-blur-2xl'
            : 'py-1'
        }`}
      >
        {/* Norva Logo Lockup -> returns to / */}
        <a
          href="/"
          onClick={(e) => handleLink(e, '/')}
          className="group flex shrink-0 items-center gap-2.5 select-none"
        >
          <img
            src="/logo.png"
            alt="Norva logo"
            width={28}
            height={28}
            className="h-7 w-7 rounded-md object-contain transition-transform group-hover:scale-105"
          />
          <span className="text-[17px] font-semibold tracking-tight text-[#17171C]">Norva</span>
        </a>

        {/* Center Navigation (Desktop) */}
        <nav className="hidden items-center gap-8 text-[14px] font-medium text-[#5A5A66] md:flex">
          {navLinks.map((link) => {
            const isActive =
              (link.href === '/examples' && currentPath === '/examples') ||
              (link.href === '/pricing' && currentPath === '/pricing');
            return (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => handleLink(e, link.href)}
                className={`transition-colors hover:text-[#17171C] ${
                  isActive ? 'text-[#7B5CF0]' : ''
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Right CTA + Mobile Menu Button */}
        <div className="flex items-center gap-2.5">
          {isAdminRoute ? null : signedIn ? (
            <a
              href={INSTAGRAM_ONLY ? '/app#leads' : '/app'}
              onClick={(e) => handleLink(e, INSTAGRAM_ONLY ? '/app#leads' : '/app')}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#17171C] px-3.5 py-2 text-[13px] font-medium text-white transition-all hover:bg-black hover:shadow-lg hover:shadow-black/10 sm:px-4 sm:text-[13.5px]"
            >
              Open App
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          ) : isFounder ? null : (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                if (currentPath !== '/') {
                  onNavigate('/');
                  setTimeout(() => {
                    document.getElementById('hero-waitlist-input')?.focus();
                  }, 250);
                } else {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                  setTimeout(() => {
                    document.getElementById('hero-waitlist-input')?.focus();
                  }, 300);
                }
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#17171C] px-3.5 py-2 text-[13px] font-medium text-white transition-all hover:bg-black hover:shadow-lg hover:shadow-black/10 sm:px-4 sm:text-[13.5px]"
            >
              Join waitlist
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-black/[0.08] bg-white/80 text-[#17171C] backdrop-blur-md md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Dropdown Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="liquid-glass-card mx-auto mt-2 max-w-[1240px] rounded-2xl p-3 md:hidden"
          >
            <nav className="flex flex-col gap-1">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleLink(e, link.href)}
                  className="rounded-xl px-3.5 py-2.5 text-[14.5px] font-medium text-[#17171C] transition-colors hover:bg-black/[0.04]"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>

    {!signedIn && !isFounder && !isAdminRoute && (
      <div className="fixed right-4 bottom-4 left-4 z-40 md:hidden">
        <button
          type="button"
          onClick={() => {
            if (currentPath !== '/') {
              onNavigate('/');
              setTimeout(() => {
                document.getElementById('hero-waitlist-input')?.focus();
              }, 250);
            } else {
              window.scrollTo({ top: 0, behavior: 'smooth' });
              setTimeout(() => {
                document.getElementById('hero-waitlist-input')?.focus();
              }, 300);
            }
          }}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#17171C] py-3.5 text-[14.5px] font-medium text-white shadow-[0_14px_32px_-8px_rgba(23,23,28,0.45)] backdrop-blur-xl transition-all active:scale-[0.98]"
        >
          <span>Join the waitlist</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    )}
    </>
  );
}
