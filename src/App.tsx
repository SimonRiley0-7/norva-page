import { useCallback, useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import { Background } from './components/Background';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { Marquee } from './components/Marquee';
import { StackingPipeline } from './components/StackingPipeline';
import { CapabilityStage } from './components/CapabilityStage';
import { WorkflowsSection } from './components/WorkflowsSection';
import { IntentToActionSection } from './components/IntentToActionSection';
import { SafetySection } from './components/SafetySection';
import { ProblemSection } from './components/ProblemSection';
import { FAQSection } from './components/FAQSection';
import { ClosingCTA } from './components/ClosingCTA';
import { Footer } from './components/Footer';
import { PrivacyPage } from './pages/PrivacyPage';
import { TermsPage } from './pages/TermsPage';
import { ExamplesPage } from './pages/ExamplesPage';
import { PricingPage } from './pages/PricingPage';
import { ContactPage } from './pages/ContactPage';
import { AdminPage } from './pages/AdminPage';
import { AdminInstagramPage } from './pages/AdminInstagramPage';
import { LoginPage } from './pages/LoginPage';
import { AppDashboardPage } from './pages/AppDashboardPage';

const INSTAGRAM_ONLY = import.meta.env.VITE_INSTAGRAM_ONLY === 'true';

function normalizePath(pathname: string) {
  const clean = pathname.replace(/\/+$/, '');
  return clean || '/';
}

const ROUTE_META: Record<
  string,
  { title: string; description: string; robots?: string }
> = {
  '/': {
    title: 'Norva — Find SaaS customers in conversations happening right now',
    description:
      'Find fresh Reddit, X and LinkedIn posts from people who need your SaaS. Reply in your voice, you approve every post.',
  },
  '/examples': {
    title: 'Real Reply Examples — Norva',
    description:
      'See how Norva sounds like you across Reddit, X, and LinkedIn — helping first, pitching only when it fits, and attributing signups and downloads.',
  },
  '/pricing': {
    title: 'Pricing — Norva',
    description: 'Simple pay-as-you-go Instagram lead pricing — ₹100 for 250 leads or custom Enterprise.',
  },
  '/contact': {
    title: 'Contact — Norva',
    description:
      'Questions about Norva Private Beta access, partnerships, or platform integrations? Reach us at hello@meetnorva.com.',
  },
  '/privacy': {
    title: 'Privacy Policy — Norva',
    description:
      'How Norva handles account data, product profiles, optional Writing Style DNA samples, OAuth tokens, and strict user-level data isolation.',
  },
  '/terms': {
    title: 'Terms of Service — Norva',
    description:
      'Norva Terms of Service covering Private Beta availability, acceptable use, and platform compliance across Reddit, X, and LinkedIn.',
  },
  '/login': {
    title: 'Sign In — Norva',
    description: 'Sign in to your Norva founder workspace.',
    robots: 'noindex, nofollow',
  },
  '/app': {
    title: 'Workspace — Norva',
    description: 'Norva founder command center.',
    robots: 'noindex, nofollow',
  },
  '/admin': {
    title: 'Founder Console — Norva',
    description: 'Norva admin console.',
    robots: 'noindex, nofollow',
  },
  '/admin/instagram': {
    title: 'Instagram Pilot Tracking — Norva',
    description: 'Norva Instagram tracking console.',
    robots: 'noindex, nofollow',
  },
};

export function App() {
  const [currentPath, setCurrentPath] = useState(() =>
    typeof window !== 'undefined' ? normalizePath(window.location.pathname) : '/',
  );

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Handle Supabase OAuth / magic-link callback if it lands on /#access_token=...
  useEffect(() => {
    if (!supabase || typeof window === 'undefined') return;
    if (!window.location.hash.includes('access_token=')) return;
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session) {
        const dest =
          sessionStorage.getItem('norva_post_login_redirect') ||
          (INSTAGRAM_ONLY ? '/app#leads' : '/app');
        sessionStorage.removeItem('norva_post_login_redirect');
        window.history.replaceState(null, '', dest);
        setCurrentPath(normalizePath(dest.split('#')[0] || '/app'));
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const meta = ROUTE_META[currentPath] || ROUTE_META['/'];
    document.title = meta.title;

    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', meta.description);

    const robotsEl = document.querySelector('meta[name="robots"]');
    if (robotsEl) {
      robotsEl.setAttribute(
        'content',
        meta.robots || 'index, follow, max-image-preview:large, max-snippet:-1',
      );
    }

    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) {
      const pathSuffix = currentPath === '/' ? '/' : currentPath;
      canonicalEl.setAttribute('href', `https://www.meetnorva.com${pathSuffix}`);
    }
  }, [currentPath]);

  useEffect(() => {
    const host = window.location.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.endsWith('.local') ||
      currentPath.startsWith('/admin') ||
      currentPath === '/app' ||
      currentPath === '/login' ||
      localStorage.getItem('norva_is_founder') === '1'
    ) {
      return;
    }
    const key = `norva_visited_${currentPath}`;
    if (sessionStorage.getItem(key)) return;

    let cancelled = false;
    (async () => {
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        if (cancelled || data.session) return;
      }
      sessionStorage.setItem(key, '1');
      await fetch('/api/track-visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          path: currentPath,
          referrer: document.referrer || '',
          search: window.location.search || '',
        }),
      }).catch(() => {});
    })();

    return () => {
      cancelled = true;
    };
  }, [currentPath]);

  const navigate = useCallback((to: string) => {
    const [rawPath, hash] = to.split('#');
    const targetPath = normalizePath(rawPath || '/');

    if (normalizePath(window.location.pathname) !== targetPath) {
      window.history.pushState(null, '', hash ? `${targetPath}#${hash}` : targetPath);
      setCurrentPath(targetPath);
    }

    if (hash) {
      setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: hash === 'beta-waitlist' ? 'center' : 'start' });
          if (hash === 'beta-waitlist') {
            setTimeout(() => document.getElementById('beta-email-input')?.focus(), 420);
          }
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const scrollToBeta = () => navigate('/#beta-waitlist');

  const isAppRoute = currentPath === '/app';

  return (
    <div className="relative min-h-screen bg-[#FAF9F7] text-[#17171C]">
      <Background />
      <Navbar currentPath={currentPath} onNavigate={navigate} />
      <main className="relative z-10">
        {currentPath === '/admin' ? (
          <AdminPage
            onNavigateHome={() => navigate('/')}
            onNavigateInstagramAdmin={() => navigate('/admin/instagram')}
          />
        ) : currentPath === '/admin/instagram' ? (
          <AdminInstagramPage
            onNavigateAdmin={() => navigate('/admin')}
            onNavigateHome={() => navigate('/')}
          />
        ) : currentPath === '/login' ? (
          <LoginPage
            onSuccess={() => {
              const dest =
                sessionStorage.getItem('norva_post_login_redirect') ||
                (INSTAGRAM_ONLY ? '/app#leads' : '/app');
              sessionStorage.removeItem('norva_post_login_redirect');
              navigate(dest);
            }}
          />
        ) : currentPath === '/app' ? (
          <AppDashboardPage onRequireLogin={() => navigate('/login')} />
        ) : currentPath === '/privacy' ? (
          <PrivacyPage />
        ) : currentPath === '/terms' ? (
          <TermsPage />
        ) : currentPath === '/examples' ? (
          <ExamplesPage onJoinBeta={scrollToBeta} />
        ) : currentPath === '/pricing' ? (
          <PricingPage onNavigate={navigate} />
        ) : currentPath === '/contact' ? (
          <ContactPage />
        ) : (
          <>
            <Hero />
            <Marquee onSelectPrompt={scrollToBeta} />
            <StackingPipeline />
            <CapabilityStage />
            <WorkflowsSection />
            <IntentToActionSection />
            <SafetySection />
            <ProblemSection />
            <FAQSection />
            <ClosingCTA />
          </>
        )}
      </main>
      {!isAppRoute && <Footer onNavigate={navigate} />}
    </div>
  );
}

export default App;
