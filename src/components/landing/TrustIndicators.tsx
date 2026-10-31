import { ShieldCheck, Radio, FileSpreadsheet, KeySquare } from 'lucide-react';

export default function TrustIndicators() {
  const indicators = [
    {
      title: 'Secure Visitor Verification',
      desc: 'Cryptographic 6-digit PINs & one-time check-in tokenization',
      icon: ShieldCheck,
      accent: 'emerald',
    },
    {
      title: 'Real-Time Incident Awareness',
      desc: 'Instant emergency SOS broadcast & gate arrival notifications',
      icon: Radio,
      accent: 'sky',
    },
    {
      title: 'Digital Entry Records',
      desc: 'Immutable check-in/out timestamps with exportable audit logs',
      icon: FileSpreadsheet,
      accent: 'emerald',
    },
    {
      title: 'Role-Based Access Control',
      desc: 'Enforced authorization barriers for Admins, Guards, & Residents',
      icon: KeySquare,
      accent: 'amber',
    },
  ];

  return (
    <section className="relative z-10 border-y border-[#263449] bg-[#101B2D]/50 backdrop-blur-md py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {indicators.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="group flex items-start gap-3.5 p-3 rounded-xl hover:bg-[#101B2D]/90 transition-colors duration-200"
              >
                <div className="w-10 h-10 rounded-lg bg-[#08111F] border border-[#263449] group-hover:border-emerald-500/40 flex items-center justify-center shrink-0 transition-colors">
                  <Icon className="w-5 h-5 text-emerald-400 group-hover:scale-110 transition-transform" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-100 tracking-tight">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
