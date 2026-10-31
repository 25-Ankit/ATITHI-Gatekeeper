import { ArrowRight, ShieldCheck, Sparkles, Lock, Building } from 'lucide-react';
import AtithiLogo from '@/components/brand/AtithiLogo';

interface FinalCTAProps {
  onGetStarted: () => void;
}

export default function FinalCTA({ onGetStarted }: FinalCTAProps) {
  return (
    <section className="relative py-24 sm:py-32 bg-[#08111F] overflow-hidden border-t border-[#263449]">
      {/* Background radial atmosphere */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-emerald-500/10 rounded-full blur-[140px]" />
      </div>

      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl bg-gradient-to-b from-[#101B2D] via-[#101B2D]/90 to-[#08111F] border border-emerald-500/40 p-8 sm:p-14 text-center shadow-2xl shadow-emerald-500/10 space-y-8">
          {/* Brand Logo & Descriptor */}
          <div className="inline-flex justify-center mb-2">
            <AtithiLogo size="lg" />
          </div>

          {/* Tagline Badge */}
          <div>
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#08111F] border border-[#263449] text-xs font-semibold text-emerald-400">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              Your Society. Your Security. Your Control.
            </span>
          </div>

          {/* Big Headline */}
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-50 tracking-tight leading-tight max-w-3xl mx-auto">
            Make Your Society Smarter.{' '}
            <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent">
              Make Every Entry Safer.
            </span>
          </h2>

          {/* Supporting Text */}
          <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Bring visitor management, resident communication and gate security together through
            one intelligent platform.
          </p>

          {/* Actions */}
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={onGetStarted}
              className="btn-primary group flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl font-bold text-base transition-all shadow-xl active:scale-[0.98] cursor-pointer"
            >
              <ShieldCheck className="w-5 h-5 text-white" />
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>

          {/* Trust points underneath */}
          <div className="pt-6 border-t border-[#263449]/70 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
              HTTP-Only Encrypted Sessions
            </span>
            <span className="flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-emerald-400" />
              Multi-Wing Society Scale
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Role-Based Gate Authorization
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
