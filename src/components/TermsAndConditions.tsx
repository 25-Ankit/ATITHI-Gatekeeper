// ===== TERMS AND CONDITIONS PAGE — ATITHI — THE GATEKEEPER =====
import { FileText, ArrowLeft } from 'lucide-react';
import AtithiLogo from '@/components/brand/AtithiLogo';

interface Props {
  onBack: () => void;
}

export default function TermsAndConditions({ onBack }: Props) {
  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#17212B] animate-fade-in">
      <header className="bg-[#FFFFFF] border-b border-[#E5E7EB] sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="btn-outline flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <div className="h-5 w-px bg-[#E5E7EB]" />
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#1E3A5F]" />
              <h1 className="text-sm font-bold text-[#17212B]">Terms &amp; Conditions</h1>
            </div>
          </div>
          <AtithiLogo size="sm" theme="light" />
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 pb-20">
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E5E7EB] p-6 sm:p-10 shadow-subtle space-y-6">
          <div className="border-b border-[#E5E7EB] pb-4">
            <h2 className="text-2xl font-black text-[#17212B] tracking-tight">
              Terms &amp; Conditions for ATITHI — THE GATEKEEPER
            </h2>
            <p className="text-xs text-[#667085] mt-1 font-mono">Last updated: October 2026</p>
          </div>

          <div className="space-y-6 text-sm text-[#17212B] leading-relaxed">
            <section>
              <h3 className="text-base font-bold text-[#17212B] mb-2">1. Acceptance of Terms</h3>
              <p className="text-[#667085]">
                By accessing or using <strong className="text-[#17212B]">ATITHI — THE GATEKEEPER</strong>, you agree to these Terms and Conditions.
                If you do not agree, please do not use the application.
              </p>
            </section>

            <section>
              <h3 className="text-base font-bold text-[#17212B] mb-2">2. Purpose</h3>
              <p className="text-[#667085]">
                <strong className="text-[#17212B]">ATITHI — THE GATEKEEPER</strong> is an intelligent residential society gate-management platform that
                connects residents, security guards and administrators through secure visitor authorization, digital access
                management and real-time security notifications.
              </p>
            </section>

            <section>
              <h3 className="text-base font-bold text-[#17212B] mb-2">3. User Roles &amp; Responsibilities</h3>
              <ul className="list-disc pl-5 space-y-1.5 text-[#667085]">
                <li><strong className="text-[#17212B]">Admin:</strong> Responsible for provisioning flat configurations, gates, and assigning user credentials.</li>
                <li><strong className="text-[#17212B]">Resident:</strong> Responsible for generating passes only for authorized guests and triggering SOS alerts strictly during genuine emergencies.</li>
                <li><strong className="text-[#17212B]">Security Guard:</strong> Responsible for verifying 6-digit visitor PINs and monitoring physical gate access checkpoints.</li>
              </ul>
            </section>

            <section>
              <h3 className="text-base font-bold text-[#17212B] mb-2">4. Disclaimers &amp; Society Governance</h3>
              <p className="text-[#667085]">
                The platform is operated under the auspices of your residential society management. Access is controlled
                and managed in accordance with society rules and applicable municipal bylaws.
              </p>
            </section>

            <section>
              <h3 className="text-base font-bold text-[#17212B] mb-2">5. Contact</h3>
              <p className="text-[#667085]">
                For questions about these Terms, please contact your residential society administration committee.
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
