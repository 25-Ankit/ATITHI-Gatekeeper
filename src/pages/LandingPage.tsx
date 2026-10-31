import Navbar from '@/components/landing/Navbar';
import Hero from '@/components/landing/Hero';
import TrustIndicators from '@/components/landing/TrustIndicators';
import Features from '@/components/landing/Features';
import HowItWorks from '@/components/landing/HowItWorks';
import ProductShowcase from '@/components/landing/ProductShowcase';
import SecuritySection from '@/components/landing/SecuritySection';
import FinalCTA from '@/components/landing/FinalCTA';
import Footer from '@/components/landing/Footer';

interface LandingPageProps {
  onSignIn: () => void;
  onGetStarted: () => void;
  onPrivacy: () => void;
  onTerms: () => void;
  onNavigateDashboard?: () => void;
}

export default function LandingPage({
  onSignIn,
  onGetStarted,
  onPrivacy,
  onTerms,
  onNavigateDashboard,
}: LandingPageProps) {
  const handleExplore = () => {
    const el = document.querySelector('#features');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#08111F] text-slate-100 selection:bg-emerald-500 selection:text-[#08111F]">
      {/* SECTION 1 – STICKY GLASS NAVBAR */}
      <Navbar
        onSignIn={onSignIn}
        onGetStarted={onGetStarted}
        onNavigateDashboard={onNavigateDashboard}
      />

      <main>
        {/* SECTION 2 – HERO SECTION */}
        <Hero onGetStarted={onGetStarted} onExplore={handleExplore} />

        {/* SECTION 3 – TRUST INDICATORS */}
        <TrustIndicators />

        {/* SECTION 4 – COMPLETE FEATURE SUITE */}
        <Features />

        {/* SECTION 5 – HOW ATITHI WORKS (3-STEP PROTOCOL) */}
        <HowItWorks />

        {/* SECTION 6 – PRODUCT SHOWCASE (3 DASHBOARD CONSOLES) */}
        <ProductShowcase />

        {/* SECTION 7 – SECURITY SECTION */}
        <SecuritySection />

        {/* SECTION 8 – FINAL CALL TO ACTION */}
        <FinalCTA onGetStarted={onGetStarted} />
      </main>

      {/* SECTION 9 – FOOTER */}
      <Footer onPrivacy={onPrivacy} onTerms={onTerms} onSignIn={onSignIn} />
    </div>
  );
}
