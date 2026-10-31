import { useState, useEffect } from 'react';
import {
  Shield,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Bell,
  UserCheck,
  ChevronRight,
  ShieldCheck,
  Play,
  Pause,
  RotateCcw,
} from 'lucide-react';

interface HeroProps {
  onGetStarted: () => void;
  onExplore: () => void;
}

interface DemoStep {
  step: number;
  label: string;
  actor: string;
  badge: string;
  description: string;
  detail: string;
  pin?: string;
  statusColor: string;
}

const DEMO_STEPS: DemoStep[] = [
  {
    step: 1,
    label: 'Pass Created',
    actor: 'Resident App',
    badge: 'Step 1 of 5',
    description: 'Resident generates secure 6-digit one-time gate PIN',
    detail: 'Visitor: Vikram Sharma • Dest: Flat B-402 • Valid for 24 hours',
    pin: '849 204',
    statusColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  },
  {
    step: 2,
    label: 'Gate Arrival',
    actor: 'Main North Gate',
    badge: 'Step 2 of 5',
    description: 'Visitor arrives at checkpoint and announces destination',
    detail: 'Guard checkpoint prompts for 6-digit visitor verification code',
    pin: '849 204',
    statusColor: 'text-sky-400 bg-sky-500/10 border-sky-500/30',
  },
  {
    step: 3,
    label: 'PIN Verification',
    actor: 'Guard Terminal',
    badge: 'Step 3 of 5',
    description: 'Guard enters PIN into cryptographic verification console',
    detail: 'Server validates cryptographic HMAC digest & gate permissions',
    pin: '849 204',
    statusColor: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
  },
  {
    step: 4,
    label: 'Access Approved',
    actor: 'Gate Controller',
    badge: 'Step 4 of 5',
    description: 'Entry approved atomically & digital log recorded in registry',
    detail: 'Boom barrier lifts • One-time PIN consumed & invalidated',
    pin: 'VERIFIED',
    statusColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  },
  {
    step: 5,
    label: 'Instant Alert',
    actor: 'Resident Flat B-402',
    badge: 'Step 5 of 5',
    description: 'Real-time entry notification delivered to resident flat',
    detail: 'Socket notification: Vikram Sharma checked in via North Gate',
    pin: 'COMPLETE',
    statusColor: 'text-teal-400 bg-teal-500/10 border-teal-500/30',
  },
];

export default function Hero({ onGetStarted, onExplore }: HeroProps) {
  const [activeStep, setActiveStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % DEMO_STEPS.length);
    }, 3800);
    return () => clearInterval(timer);
  }, [isPlaying]);

  const currentStep = DEMO_STEPS[activeStep];

  return (
    <section id="home" className="relative pt-28 pb-20 md:pt-36 md:pb-32 overflow-hidden bg-[#08111F]">
      {/* Ambient background lighting and architectural grid */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Emerald radial glow top right */}
        <div className="absolute -top-40 right-[-10%] w-[600px] h-[600px] rounded-full bg-emerald-500/10 blur-[130px]" />
        {/* Deep blue radial glow bottom left */}
        <div className="absolute -bottom-20 left-[-10%] w-[550px] h-[550px] rounded-full bg-blue-600/10 blur-[140px]" />
        {/* Subtle geometric grid */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, #10B981 1px, transparent 0)`,
            backgroundSize: '40px 40px',
          }}
        />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Column: Hero Copy & Value Proposition */}
          <div className="lg:col-span-7 space-y-6 text-left">
            {/* Official Brand Badge */}
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#101B2D] border border-[#263449] shadow-sm">
              <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
                ATITHI — THE GATEKEEPER
              </span>
              <span className="text-slate-600">|</span>
              <span className="text-xs font-medium text-slate-400 hidden sm:inline">Next-Gen Gate Security</span>
            </div>

            {/* Hero Headline */}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-slate-50 tracking-tight leading-[1.1] sm:leading-[1.12]">
              Every Entry.{' '}
              <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent">
                Every Visitor.
              </span>{' '}
              Under Control.
            </h1>

            {/* Supporting Text */}
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl font-normal">
              Experience smarter community living with{' '}
              <strong className="text-slate-100 font-semibold">ATITHI — THE GATEKEEPER</strong>. Manage visitors,
              authorize entry, monitor security and connect residents with their society through one intelligent platform.
            </p>

            {/* Official Brand Tagline Callout */}
            <div className="flex items-center gap-3 py-2 px-4 rounded-xl bg-[#101B2D]/70 border border-[#263449] max-w-fit">
              <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
              <p className="text-xs sm:text-sm font-semibold tracking-wide text-slate-200">
                &ldquo;Your Society. Your Security. Your Control.&rdquo;
              </p>
            </div>

            {/* CTA Buttons */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <button
                onClick={onGetStarted}
                className="btn-primary group flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl font-bold text-sm transition-all duration-200 shadow-lg active:scale-[0.98]"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                onClick={onExplore}
                className="btn-secondary flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-sm transition-all active:scale-[0.98]"
              >
                <span>Explore Platform</span>
                <ChevronRight className="w-4 h-4 text-slate-300" />
              </button>
            </div>

            {/* Quick Feature Proof Pills */}
            <div className="pt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 border-t border-[#263449]/70">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>One-Time 6-Digit PINs</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Instant Guard Sync</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>1-Tap Emergency SOS</span>
              </div>
            </div>
          </div>

          {/* Right Column: Hero Visual & Interactive Visitor Flow Animation */}
          <div className="lg:col-span-5 relative">
            {/* Visual Glass Frame Container */}
            <div className="relative rounded-2xl bg-gradient-to-b from-[#101B2D] to-[#08111F] p-4 sm:p-5 border border-[#263449] shadow-2xl shadow-black/60">
              {/* Header of Simulated Demonstration Visual */}
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#263449]/80">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                  <span className="text-[11px] font-mono text-slate-400 ml-1.5 font-medium">
                    visitor-verification-engine
                  </span>
                </div>
                {/* Demo Play/Pause Controls */}
                <div className="flex items-center gap-1.5 bg-[#08111F] px-2 py-1 rounded-md border border-[#263449]">
                  <button
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="p-1 text-slate-400 hover:text-emerald-400 transition-colors"
                    title={isPlaying ? 'Pause animation' : 'Play animation'}
                    aria-label={isPlaying ? 'Pause demonstration' : 'Resume demonstration'}
                  >
                    {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  </button>
                  <button
                    onClick={() => setActiveStep(0)}
                    className="p-1 text-slate-400 hover:text-emerald-400 transition-colors"
                    title="Restart flow"
                    aria-label="Restart demonstration"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                  <span className="text-[10px] text-slate-500 ml-1 font-mono">
                    {activeStep + 1}/{DEMO_STEPS.length}
                  </span>
                </div>
              </div>

              {/* Architectural Society Gate Banner Preview */}
              <div className="relative rounded-xl overflow-hidden mb-4 border border-[#263449] h-32 sm:h-36 bg-[#050B14]">
                <img
                  src="/assets/visuals/society-entrance.svg"
                  alt="Modern Residential Gate Entrance"
                  className="w-full h-full object-cover object-center opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#08111F] via-transparent to-transparent" />
                <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[11px]">
                  <span className="px-2 py-0.5 rounded-md bg-[#08111F]/80 backdrop-blur-sm border border-[#263449] text-emerald-400 font-mono">
                    ● Gate 1: North Portal Active
                  </span>
                  <span className="text-slate-400 font-mono text-[10px]">Secure SSL &bull; RFID Ready</span>
                </div>
              </div>

              {/* Digital Pass Demonstration Card */}
              <div className="p-4 rounded-xl bg-[#08111F] border border-[#263449] space-y-3.5 shadow-inner">
                {/* Step indicator pills */}
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full border ${currentStep.statusColor}`}>
                    {currentStep.badge}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">{currentStep.actor}</span>
                </div>

                {/* Animated Status Detail */}
                <div>
                  <h4 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                    {currentStep.label}
                  </h4>
                  <p className="text-xs text-slate-300 mt-0.5">{currentStep.description}</p>
                </div>

                {/* Cryptographic 6-Digit PIN Simulation */}
                <div className="p-3 rounded-lg bg-[#101B2D] border border-[#263449] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-mono tracking-wider text-emerald-400 font-semibold block">
                      Verification Key
                    </span>
                    <span className="text-lg font-mono font-black text-slate-50 tracking-[0.25em]">
                      {currentStep.pin}
                    </span>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-[10px] text-slate-400">HMAC-SHA256</span>
                    <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                      <Shield className="w-3 h-3 text-emerald-400" />
                      {activeStep >= 3 ? 'Verified' : 'One-Time'}
                    </span>
                  </div>
                </div>

                {/* Event detail banner */}
                <div className="text-[11px] text-slate-400 bg-[#08111F]/70 px-2.5 py-1.5 rounded border border-[#263449]/70 font-mono">
                  &gt; {currentStep.detail}
                </div>
              </div>

              {/* Progress Stepper Bars */}
              <div className="mt-4 grid grid-cols-5 gap-1.5">
                {DEMO_STEPS.map((s, idx) => (
                  <button
                    key={s.step}
                    onClick={() => setActiveStep(idx)}
                    className="group relative h-1.5 rounded-full overflow-hidden bg-slate-800 transition-all focus:outline-none"
                    aria-label={`Jump to demo step ${s.step}: ${s.label}`}
                  >
                    <div
                      className={`h-full transition-all duration-300 ${
                        idx === activeStep
                          ? 'bg-emerald-400 w-full'
                          : idx < activeStep
                          ? 'bg-emerald-600/70 w-full'
                          : 'w-0'
                      }`}
                    />
                  </button>
                ))}
              </div>

              {/* Decorative Demonstration Notice */}
              <p className="mt-3 text-[10px] text-center text-slate-500 italic">
                Interactive demonstration of ATITHI gate authorization flow.
              </p>
            </div>

            {/* Floating Live Notification Pill */}
            <div className="hidden sm:flex absolute -bottom-5 -left-6 items-center gap-3 bg-[#101B2D]/95 backdrop-blur-md border border-[#263449] px-4 py-2.5 rounded-xl shadow-xl shadow-black/40">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div className="text-left">
                <p className="text-xs font-semibold text-slate-200">Resident Notification Sent</p>
                <p className="text-[10px] text-emerald-400 font-mono">Flat B-402 &bull; Instant Delivery</p>
              </div>
            </div>

            {/* Floating Role Pill */}
            <div className="hidden sm:flex absolute -top-4 -right-4 items-center gap-2 bg-[#101B2D]/95 backdrop-blur-md border border-[#263449] px-3 py-1.5 rounded-lg shadow-lg">
              <UserCheck className="w-3.5 h-3.5 text-sky-400" />
              <span className="text-[11px] font-medium text-slate-300">Guard Verified</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
