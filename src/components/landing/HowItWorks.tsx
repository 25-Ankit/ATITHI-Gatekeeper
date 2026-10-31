import { useState } from 'react';
import {
  Smartphone,
  ShieldCheck,
  CheckCircle,
  DoorOpen,
  ArrowRight,
  Sparkles,
  Lock,
  User,
} from 'lucide-react';

export default function HowItWorks() {
  const [activeStepIndex, setActiveStepIndex] = useState(0);

  const steps = [
    {
      number: '01',
      title: 'Resident Pre-Approves Visitor',
      actor: 'Resident App',
      tagline: 'Instant 6-digit cryptographic PIN issuance',
      description:
        'The resident logs in, specifies the visitor name and arrival date/time window, and generates an encrypted six-digit pass code in one tap. The resident shares the code directly with the guest.',
      highlight: 'Cryptographic HMAC & 24h Expiry Protection',
      icon: Smartphone,
      preview: {
        title: 'Visitor Pass Generation',
        guest: 'Rahul Varma (Delivery / Guest)',
        pin: '619 402',
        status: 'Pass Issued • Ready for Gate Arrival',
      },
    },
    {
      number: '02',
      title: 'Visitor Arrives at the Gate',
      actor: 'Security Checkpoint',
      tagline: 'Verbal PIN exchange at security booth',
      description:
        'Upon arriving at the society gate barrier, the visitor verbally communicates the 6-digit PIN and flat number to the on-duty security guard. No paperwork or physical signatures required.',
      highlight: 'Frictionless, contactless arrival experience',
      icon: DoorOpen,
      preview: {
        title: 'Gate 01 Arrival Terminal',
        guest: 'Visitor at Boom Barrier #1',
        pin: '619 402',
        status: 'Guard Enters PIN on Guard Console',
      },
    },
    {
      number: '03',
      title: 'Guard Verifies Entry',
      actor: 'Guard System & Barrier',
      tagline: 'Atomic verification & instant resident push alert',
      description:
        'The guard submits the PIN into the system. The server validates the HMAC hash, gate assignment, and expiration, marks the pass as consumed, lifts the barrier, and pushes an instant alert to the resident.',
      highlight: 'Instant Socket Notification to Flat & CSV Logging',
      icon: ShieldCheck,
      preview: {
        title: 'Access Granted • Entry #1084',
        guest: 'Verified: Flat B-402 Access Approved',
        pin: 'CONSUMED',
        status: 'Barrier Lifts • Resident Notified Instantly',
      },
    },
  ];

  return (
    <section id="how-it-works" className="relative py-24 sm:py-32 bg-[#08111F] border-t border-[#263449]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 sm:mb-20">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#101B2D] border border-[#263449] mb-4">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
              Three-Step Protocol
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-50 tracking-tight">
            How{' '}
            <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
              ATITHI Works
            </span>
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-400 leading-relaxed">
            From pass creation to gate authorization in three intuitive steps.
            Clean, verifiable, and completely secure.
          </p>
        </div>

        {/* Step Navigation Pill Selector for quick toggling & responsive tab access */}
        <div className="flex items-center justify-center gap-2 sm:gap-4 mb-12">
          {steps.map((st, idx) => (
            <button
              key={st.number}
              onClick={() => setActiveStepIndex(idx)}
              className={`flex items-center gap-2 px-4 sm:px-6 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                activeStepIndex === idx
                  ? 'bg-[#111827] text-white border border-[#1E3A5F] shadow-lg'
                  : 'bg-[#101B2D] text-slate-400 hover:text-slate-200 border border-[#263449]'
              }`}
            >
              <span className="font-mono">{st.number}</span>
              <span className="hidden sm:inline">{st.title.split(' ')[0]} {st.title.split(' ')[1]}</span>
            </button>
          ))}
        </div>

        {/* Interactive Step Timeline Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-[#101B2D] rounded-3xl p-6 sm:p-10 border border-[#263449] shadow-2xl">
          {/* Left: Step details */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center gap-3">
              <span className="text-3xl sm:text-4xl font-mono font-black text-emerald-400">
                {steps[activeStepIndex].number}
              </span>
              <div className="h-6 w-[1px] bg-[#263449]" />
              <span className="text-xs uppercase tracking-[0.2em] font-mono text-slate-400 bg-[#08111F] px-3 py-1 rounded-md border border-[#263449]">
                {steps[activeStepIndex].actor}
              </span>
            </div>

            <h3 className="text-2xl sm:text-3xl font-black text-slate-100 tracking-tight">
              {steps[activeStepIndex].title}
            </h3>

            <p className="text-base text-slate-300 leading-relaxed">
              {steps[activeStepIndex].description}
            </p>

            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#08111F] border border-emerald-500/30 text-emerald-300 text-xs sm:text-sm font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{steps[activeStepIndex].highlight}</span>
            </div>

            <div className="flex items-center gap-4 pt-2">
              <button
                disabled={activeStepIndex === 0}
                onClick={() => setActiveStepIndex((prev) => Math.max(0, prev - 1))}
                className="btn-secondary px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all"
              >
                Previous Step
              </button>
              <button
                disabled={activeStepIndex === steps.length - 1}
                onClick={() => setActiveStepIndex((prev) => Math.min(steps.length - 1, prev + 1))}
                className="btn-primary flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all"
              >
                <span>Next Step</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Right: Step Visual Demonstration Card */}
          <div className="lg:col-span-5">
            <div className="p-6 rounded-2xl bg-[#08111F] border border-[#263449] space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-[#263449] pb-3">
                <span className="text-xs font-mono text-emerald-400 flex items-center gap-1.5 font-bold">
                  <Lock className="w-3.5 h-3.5" />
                  {steps[activeStepIndex].preview.title}
                </span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-3 text-sm text-slate-200">
                  <User className="w-4 h-4 text-slate-400" />
                  <span>{steps[activeStepIndex].preview.guest}</span>
                </div>

                <div className="p-4 rounded-xl bg-[#101B2D] border border-emerald-500/40 text-center">
                  <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">
                    Authorization PIN
                  </span>
                  <span className="text-3xl font-mono font-black text-slate-50 tracking-[0.3em]">
                    {steps[activeStepIndex].preview.pin}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-lg">
                  <CheckCircle className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span className="font-mono text-[11px]">{steps[activeStepIndex].preview.status}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Step Timeline Summary Grid (Static for accessibility and quick comprehension) */}
        <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((st) => {
            const Icon = st.icon;
            return (
              <div
                key={st.number}
                className="p-6 rounded-2xl bg-[#101B2D]/40 border border-[#263449] hover:border-emerald-500/30 transition-colors"
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="text-2xl font-mono font-black text-emerald-400">{st.number}</span>
                  <div className="w-8 h-8 rounded-lg bg-[#08111F] border border-[#263449] flex items-center justify-center text-slate-300">
                    <Icon className="w-4 h-4 text-emerald-400" />
                  </div>
                </div>
                <h4 className="text-base font-bold text-slate-100 mb-1.5">{st.title}</h4>
                <p className="text-xs text-slate-400 leading-relaxed">{st.tagline}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
