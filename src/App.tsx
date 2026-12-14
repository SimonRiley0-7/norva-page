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

export function App() {
  const scrollToBeta = () => {
    document.getElementById('beta-waitlist')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => document.getElementById('beta-email-input')?.focus(), 450);
  };

  return (
    <div className="relative min-h-screen bg-[#FAF9F7] text-[#17171C]">
      <Background />
      <Navbar />
      <main className="relative z-10">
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
      </main>
      <Footer />
    </div>
  );
}

export default App;
