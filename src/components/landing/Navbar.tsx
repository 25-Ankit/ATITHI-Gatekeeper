import { useState, useEffect } from 'react';
import AtithiLogo from '@/components/brand/AtithiLogo';
import { Menu, X, ArrowRight, ShieldCheck, KeyRound, LayoutDashboard } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface NavbarProps {
  onSignIn: () => void;
  onGetStarted: () => void;
  onNavigateDashboard?: () => void;
}

export default function Navbar({ onSignIn, onGetStarted, onNavigateDashboard }: NavbarProps) {
  const { user, role } = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { label: 'Home', href: '#home' },
    { label: 'Features', href: '#features' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Showcase', href: '#showcase' },
    { label: 'Security', href: '#security' },
  ];

  const handleLinkClick = (href: string) => {
    setMobileMenuOpen(false);
    const element = document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'bg-[#08111F]/90 backdrop-blur-md border-b border-[#263449]/80 py-3.5 shadow-lg shadow-black/20'
          : 'bg-transparent py-5 border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          {/* Brand Logo Lockup */}
          <AtithiLogo
            size="md"
            className="hover:opacity-95 transition-opacity"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          />

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 bg-[#101B2D]/60 backdrop-blur-sm border border-[#263449] rounded-full px-4 py-1.5 shadow-inner" aria-label="Main Navigation">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(link.href);
                }}
                className="text-xs lg:text-sm font-medium text-slate-300 hover:text-emerald-400 px-3.5 py-1.5 rounded-full hover:bg-slate-800/50 transition-all duration-200"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Right Action CTAs */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <button
                onClick={onNavigateDashboard}
                className="btn-primary flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold shadow-md active:scale-[0.98]"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Go to {role ? role.toUpperCase() : 'Dashboard'}</span>
              </button>
            ) : (
              <>
                <button
                  onClick={onSignIn}
                  className="btn-secondary flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </button>
                <button
                  onClick={onGetStarted}
                  className="btn-primary group relative flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-md active:scale-[0.98]"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Get Started</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </>
            )}
          </div>

          {/* Mobile Hamburger Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-xl bg-[#101B2D] border border-[#263449] text-slate-300 hover:text-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
            aria-label={mobileMenuOpen ? 'Close Menu' : 'Open Menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#08111F]/95 backdrop-blur-xl border-b border-[#263449] px-4 pt-3 pb-6 animate-[fadeIn_0.2s_ease-out]">
          <div className="flex flex-col gap-2 pt-2">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(link.href);
                }}
                className="text-sm font-medium text-slate-300 hover:text-white py-2.5 px-3 rounded-lg hover:bg-[#101B2D] transition-colors"
              >
                {link.label}
              </a>
            ))}

            <div className="border-t border-[#263449] pt-4 mt-2 flex flex-col gap-2.5">
              {user ? (
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigateDashboard?.();
                  }}
                  className="btn-primary w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Go to {role ? role.toUpperCase() : 'Dashboard'}</span>
                </button>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onSignIn();
                    }}
                    className="btn-secondary w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>Sign In</span>
                  </button>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onGetStarted();
                    }}
                    className="btn-primary w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Get Started</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
