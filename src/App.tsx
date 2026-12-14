import { useCallback, useEffect, useState } from 'react';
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
import { ContactPage } from './pages/ContactPage';
import { AdminPage } from './pages/AdminPage';
import { LoginPage } from './pages/LoginPage';
import { AppDashboardPage } from './pages/AppDashboardPage';

function normalizePath(pathname: string) {
  const clean = pathname.replace(/\/+$/, '');
  return clean || '/';
}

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
      {!isAppRoute && <Navbar currentPath={currentPath} onNavigate={navigate} />}
      <main className="relative z-10">
        {currentPath === '/admin' ? (
          <AdminPage onNavigateHome={() => navigate('/')} />
        ) : currentPath === '/login' ? (
          <LoginPage onSuccess={() => navigate('/app')} />
        ) : currentPath === '/app' ? (
          <AppDashboardPage onRequireLogin={() => navigate('/login')} />
        ) : currentPath === '/privacy' ? (
          <PrivacyPage />
        ) : currentPath === '/terms' ? (
          <TermsPage />
        ) : currentPath === '/examples' ? (
          <ExamplesPage onJoinBeta={scrollToBeta} />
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
