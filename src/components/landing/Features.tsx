import { useState } from 'react';
import {
  Ticket,
  DoorOpen,
  Users,
  AlertTriangle,
  Building2,
  FileText,
  Check,
  Sparkles,
} from 'lucide-react';

interface FeatureItem {
  id: string;
  title: string;
  category: string;
  tagline: string;
  icon: typeof Ticket;
  badge: string;
  gradient: string;
  points: string[];
  visualMockup: {
    label: string;
    sublabel: string;
    status: string;
    metric?: string;
  };
}

const FEATURES: FeatureItem[] = [
  {
    id: 'passes',
    title: 'Digital Visitor Passes',
    category: 'Access Credentials',
    tagline: 'Cryptographically protected 6-digit entry passes created instantly by residents.',
    icon: Ticket,
    badge: 'Core Engine',
    gradient: 'from-emerald-500/20 via-emerald-500/5 to-transparent',
    points: [
      'Six-digit secure visitor PINs generated on demand',
      'One-time verification prevents unauthorized reuse',
      'Automated pass expiration window',
      'Instant resident-side pass revocation',
      'Advance visitor authorization for future dates',
    ],
    visualMockup: {
      label: 'Pass #924-118',
      sublabel: 'Guest: Ananya Sen • Wing C-201',
      status: 'Active (Expires in 22h)',
      metric: '6-Digit HMAC',
    },
  },
  {
    id: 'gate',
    title: 'Smart Gate Management',
    category: 'Guard Checkpoint',
    tagline: 'Rapid verification terminal for security personnel at society entrance gates.',
    icon: DoorOpen,
    badge: 'Real-Time Sync',
    gradient: 'from-sky-500/20 via-sky-500/5 to-transparent',
    points: [
      'Fast PIN verification at security guard booths',
      'Precise entry & exit timestamp recording',
      'Gate-level authorization to enforce assigned entryways',
      'Walk-in visitor registration & resident approval dispatch',
    ],
    visualMockup: {
      label: 'Gate 01 • Main Portal',
      sublabel: 'Guard Assigned: Ramesh Singh',
      status: 'Online • 42 Entries Today',
      metric: '0.4s Verification',
    },
  },
  {
    id: 'resident',
    title: 'Resident Management',
    category: 'Resident Portal',
    tagline: 'Complete self-service visitor control directly from the resident console.',
    icon: Users,
    badge: 'Self-Service',
    gradient: 'from-teal-500/20 via-teal-500/5 to-transparent',
    points: [
      'Pre-approve visiting guests before arrival',
      'Live review of walk-in visitor approval requests',
      'Daily domestic staff recurring passes & tracking',
      'Comprehensive visitor check-in history',
    ],
    visualMockup: {
      label: 'Flat A-602 Portal',
      sublabel: 'Resident: Priya Patel',
      status: 'Staff Pass: Active (Maid/Cook)',
      metric: '4 Active Passes',
    },
  },
  {
    id: 'sos',
    title: 'Emergency SOS',
    category: 'Life Safety',
    tagline: 'Instant society-wide security dispatch for medical or safety emergencies.',
    icon: AlertTriangle,
    badge: 'Immediate Priority',
    gradient: 'from-rose-500/20 via-rose-500/5 to-transparent',
    points: [
      'One-tap emergency alert trigger from resident dashboard',
      'Instant audio-visual broadcast to all on-duty guards',
      'Formal guard acknowledgement workflow',
      'Full timestamped incident tracking & resolution history',
    ],
    visualMockup: {
      label: 'SOS Alert #04',
      sublabel: 'Flat B-304 • Medical Assistance',
      status: 'Acknowledged by Gate 1 & 2',
      metric: '< 3s Alert Broadcast',
    },
  },
  {
    id: 'admin',
    title: 'Society Administration',
    category: 'Master Control',
    tagline: 'Centralized administration for flats, wings, gates, and personnel credentials.',
    icon: Building2,
    badge: 'Admin Console',
    gradient: 'from-indigo-500/20 via-indigo-500/5 to-transparent',
    points: [
      'Society flat & wing inventory management',
      'Gate creation & duty assignment mapping',
      'Resident and security guard account provisioning',
      'Holistic society-wide visitor traffic analytics',
    ],
    visualMockup: {
      label: 'Society Configuration',
      sublabel: 'Greenwood Heights • 120 Flats',
      status: '3 Gates • 6 Guards Active',
      metric: '100% RBAC Covered',
    },
  },
  {
    id: 'records',
    title: 'Digital Records & Audits',
    category: 'Compliance & Logs',
    tagline: 'Searchable digital registries replacing outdated paper visitor logbooks.',
    icon: FileText,
    badge: 'Immutable Registry',
    gradient: 'from-amber-500/20 via-amber-500/5 to-transparent',
    points: [
      'Complete searchable visitor check-in & check-out history',
      'Accurate entry and exit timestamps down to the second',
      'Filtering by date, gate, resident flat, and visitor name',
      'Administrative CSV exports for audits & society records',
    ],
    visualMockup: {
      label: 'Visitor Audit Export',
      sublabel: 'October 2026 Registry',
      status: 'Ready for CSV Download',
      metric: 'Full Audit Trail',
    },
  },
];

export default function Features() {
  const [selectedFeature, setSelectedFeature] = useState<string>('passes');

  return (
    <section id="features" className="relative py-24 sm:py-32 bg-[#08111F]">
      {/* Decorative background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-emerald-500/5 rounded-full blur-[140px] pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 sm:mb-20">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#101B2D] border border-[#263449] mb-4">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
              Complete Feature Suite
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-50 tracking-tight">
            Engineered for Security.{' '}
            <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
              Designed for Convenience.
            </span>
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-400 leading-relaxed">
            ATITHI — THE GATEKEEPER equips residential communities with enterprise-grade gate access,
            instant resident authorization, and tamper-proof digital records.
          </p>
        </div>

        {/* Features 6-Card Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            const isSelected = selectedFeature === feature.id;

            return (
              <div
                key={feature.id}
                onClick={() => setSelectedFeature(feature.id)}
                className={`group relative rounded-2xl p-6 sm:p-7 transition-all duration-300 cursor-pointer ${
                  isSelected
                    ? 'bg-[#101B2D] border-emerald-500/50 shadow-xl shadow-emerald-500/10'
                    : 'bg-[#101B2D]/60 hover:bg-[#101B2D] border-[#263449] hover:border-slate-600 shadow-md'
                } border flex flex-col justify-between`}
              >
                {/* Header: Icon & Category Badge */}
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${
                        isSelected
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                          : 'bg-[#08111F] text-slate-300 border border-[#263449] group-hover:text-emerald-400'
                      }`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-[#08111F] border border-[#263449] text-slate-400">
                      {feature.badge}
                    </span>
                  </div>

                  {/* Title & Tagline */}
                  <h3 className="text-xl font-bold text-slate-100 group-hover:text-emerald-300 transition-colors">
                    {feature.title}
                  </h3>
                  <p className="text-xs text-emerald-400 font-mono mt-1 mb-3">
                    // {feature.category}
                  </p>
                  <p className="text-sm text-slate-300 leading-relaxed mb-5">
                    {feature.tagline}
                  </p>

                  {/* Bullet Points */}
                  <ul className="space-y-2 mb-6">
                    {feature.points.map((pt, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Micro-Visual Card Mockup at bottom of card */}
                <div className="pt-4 border-t border-[#263449] mt-2">
                  <div className="p-3 rounded-lg bg-[#08111F] border border-[#263449]/80 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-slate-200">{feature.visualMockup.label}</p>
                      <p className="text-[11px] text-slate-400">{feature.visualMockup.sublabel}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-mono text-emerald-400 block font-medium">
                        {feature.visualMockup.status}
                      </span>
                      {feature.visualMockup.metric && (
                        <span className="text-[9.5px] text-slate-500 font-mono">
                          {feature.visualMockup.metric}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
