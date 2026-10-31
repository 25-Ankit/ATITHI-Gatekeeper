import {
  ShieldCheck,
  Lock,
  Cookie,
  Key,
  FileCheck,
  ShieldAlert,
  Server,
  Sparkles,
  CheckCircle,
} from 'lucide-react';

export default function SecuritySection() {
  const securityFeatures = [
    {
      title: 'bcrypt Password Hashing',
      desc: 'Industry-standard salting & hashing ensures user credentials cannot be reverse-engineered.',
      icon: Lock,
      badge: 'Credential Defense',
    },
    {
      title: 'HTTP-Only Authentication Cookies',
      desc: 'Session tokens stored in strict HTTP-only cookies, preventing malicious JavaScript access (XSS).',
      icon: Cookie,
      badge: 'Browser Hardening',
    },
    {
      title: 'JWT Session Authentication',
      desc: 'Signed cryptographic JSON Web Tokens authenticate every API call and WebSocket handshake.',
      icon: Key,
      badge: 'Identity Protocol',
    },
    {
      title: 'CSRF Protection',
      desc: 'Double-submitted CSRF tokens protect all state-changing endpoints from cross-site request forgery.',
      icon: ShieldCheck,
      badge: 'API Security',
    },
    {
      title: 'Server-Side Role Authorization',
      desc: 'Strict role barriers prevent residents from accessing guard verification or administrative operations.',
      icon: Server,
      badge: 'Access Control',
    },
    {
      title: 'Cryptographic 6-Digit PIN Generation',
      desc: 'Generated using high-entropy random numbers to prevent sequential guessing or pass forgery.',
      icon: Key,
      badge: 'Entropy Guarantee',
    },
    {
      title: 'HMAC-Based PIN Storage',
      desc: 'Pass PINs are transformed into HMAC digests before persistence; plaintext codes are never retained.',
      icon: Lock,
      badge: 'Zero-Knowledge Pass',
    },
    {
      title: 'One-Time PIN Verification',
      desc: 'Atomic database transactions mark passes consumed upon entry, making pass duplication impossible.',
      icon: CheckCircle,
      badge: 'Replay Protection',
    },
    {
      title: 'Gate-Level Authorization',
      desc: 'Guards can only verify entries and record visitors at their explicitly assigned society gates.',
      icon: ShieldAlert,
      badge: 'Perimeter Boundary',
    },
    {
      title: 'Instant Session Revocation',
      desc: 'Password changes, account deactivations, or logout calls immediately invalidate all active sessions.',
      icon: Server,
      badge: 'Revocation Engine',
    },
    {
      title: 'Audit-Friendly Digital Records',
      desc: 'Every check-in, check-out, and walk-in event is timestamped and logged for administrative compliance.',
      icon: FileCheck,
      badge: 'Compliance & Audits',
    },
  ];

  return (
    <section id="security" className="relative py-24 sm:py-32 bg-[#08111F] border-t border-[#263449]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 sm:mb-20">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#101B2D] border border-[#263449] mb-4">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
              Zero-Trust Architecture
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-50 tracking-tight">
            Security Is Built Into{' '}
            <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
              Every Entry.
            </span>
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-400 leading-relaxed">
            ATITHI — THE GATEKEEPER protects community gates with multi-layer cryptographic safeguards,
            defensive cookie authentication, and robust server-side access controls.
          </p>
        </div>

        {/* Security Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {securityFeatures.map((sec, idx) => {
            const Icon = sec.icon;
            return (
              <div
                key={idx}
                className="p-6 rounded-2xl bg-[#101B2D]/70 border border-[#263449] hover:border-emerald-500/40 hover:bg-[#101B2D] transition-all duration-200 group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 rounded-xl bg-[#08111F] border border-[#263449] flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 bg-[#08111F] px-2.5 py-1 rounded border border-[#263449]">
                      {sec.badge}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-100 group-hover:text-emerald-300 transition-colors">
                    {sec.title}
                  </h3>
                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                    {sec.desc}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#263449]/70 mt-4 flex items-center gap-1.5 text-[11px] text-emerald-400 font-mono">
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>Enforced at Server Middleware</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Architectural Security Seal Box */}
        <div className="mt-14 p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-[#101B2D] via-[#16243A] to-[#101B2D] border border-emerald-500/30 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center md:text-left">
            <h4 className="text-lg font-bold text-slate-100">
              Cryptographically Validated Visitor Lifecycle
            </h4>
            <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
              Every action from PIN issuance in the resident portal to check-out at the gate barrier
              is verified via tamper-proof HMAC signatures and atomic database updates.
            </p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#08111F] border border-emerald-500/40 text-emerald-400 text-xs font-mono font-semibold shrink-0">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>HMAC-SHA256 • Bcrypt 10 • JWT</span>
          </div>
        </div>
      </div>
    </section>
  );
}
