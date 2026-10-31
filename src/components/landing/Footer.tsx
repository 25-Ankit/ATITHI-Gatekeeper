import AtithiLogo from '@/components/brand/AtithiLogo';
import { ShieldCheck, Mail, MapPin } from 'lucide-react';

interface FooterProps {
  onPrivacy: () => void;
  onTerms: () => void;
  onSignIn: () => void;
}

export default function Footer({ onPrivacy, onTerms, onSignIn }: FooterProps) {
  const scrollTo = (id: string) => {
    const el = document.querySelector(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#050B14] text-slate-400 border-t border-[#263449] pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8 pb-12 border-b border-[#263449]/80">
          {/* Brand Column (Col 1-5) */}
          <div className="lg:col-span-5 space-y-4">
            <AtithiLogo size="md" />

            <p className="text-xs font-semibold text-emerald-400 tracking-wider">
              &ldquo;Your Society. Your Security. Your Control.&rdquo;
            </p>

            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              ATITHI — THE GATEKEEPER is an intelligent residential society gate-management platform
              that connects residents, security guards and administrators through secure visitor
              authorization, digital access management and real-time security notifications.
            </p>

            <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Full-Stack Enterprise Society Security Infrastructure</span>
            </div>
          </div>

          {/* Navigation Links (Col 6-7) */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Platform
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <button
                  onClick={() => scrollTo('#home')}
                  className="hover:text-sky-300 transition-colors cursor-pointer text-left"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  onClick={() => scrollTo('#features')}
                  className="hover:text-sky-300 transition-colors cursor-pointer text-left"
                >
                  Features
                </button>
              </li>
              <li>
                <button
                  onClick={() => scrollTo('#how-it-works')}
                  className="hover:text-sky-300 transition-colors cursor-pointer text-left"
                >
                  How It Works
                </button>
              </li>
              <li>
                <button
                  onClick={() => scrollTo('#showcase')}
                  className="hover:text-sky-300 transition-colors cursor-pointer text-left"
                >
                  Product Showcase
                </button>
              </li>
              <li>
                <button
                  onClick={() => scrollTo('#security')}
                  className="hover:text-sky-300 transition-colors cursor-pointer text-left"
                >
                  Security Architecture
                </button>
              </li>
            </ul>
          </div>

          {/* Key Modules (Col 8-9) */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Capabilities
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <span className="text-slate-400">Digital Visitor Passes</span>
              </li>
              <li>
                <span className="text-slate-400">Smart Gate Checkpoints</span>
              </li>
              <li>
                <span className="text-slate-400">Emergency SOS System</span>
              </li>
              <li>
                <span className="text-slate-400">Daily Staff Tracking</span>
              </li>
              <li>
                <span className="text-slate-400">Immutable Audit Logs</span>
              </li>
              <li>
                <button
                  onClick={onSignIn}
                  className="text-sky-400 hover:text-sky-300 font-semibold transition-colors cursor-pointer text-left"
                >
                  Sign In to Console →
                </button>
              </li>
            </ul>
          </div>

          {/* Contact & Administration (Col 10-12) */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Society Administration
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Resident and guard accounts are provisioned and allotted by your society management committee.
            </p>
            <div className="space-y-2 pt-1 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>Society Security Office &bull; Gate 01</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>Contact via Society Admin Console</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Legal */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p className="text-slate-500">
            &copy; {new Date().getFullYear()} ATITHI — THE GATEKEEPER. All rights reserved.
          </p>

          <div className="flex items-center gap-6">
            <button
              onClick={onPrivacy}
              className="text-slate-400 hover:text-sky-300 transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <span className="text-slate-700">&bull;</span>
            <button
              onClick={onTerms}
              className="text-slate-400 hover:text-sky-300 transition-colors cursor-pointer"
            >
              Terms &amp; Conditions
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
