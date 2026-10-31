// ===== PRIVACY POLICY PAGE — ATITHI — THE GATEKEEPER =====
import { Shield, ArrowLeft } from 'lucide-react';
import AtithiLogo from '@/components/brand/AtithiLogo';

interface Props {
  onBack: () => void;
}

export default function PrivacyPolicy({ onBack }: Props) {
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
              <Shield className="w-4 h-4 text-[#1E3A5F]" />
              <h1 className="text-sm font-bold text-[#17212B]">Privacy Policy</h1>
            </div>
          </div>
          <AtithiLogo size="sm" theme="light" />
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 pb-20">
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E5E7EB] p-6 sm:p-10 shadow-subtle space-y-6">
          <div className="border-b border-[#E5E7EB] pb-4">
            <h2 className="text-2xl font-black text-[#17212B] tracking-tight">
              Privacy Policy for ATITHI — THE GATEKEEPER
            </h2>
            <p className="text-xs text-[#667085] mt-1 font-mono">Last updated: October 2026</p>
          </div>

          <div className="space-y-6 text-sm text-[#17212B] leading-relaxed">
            <section>
              <h3 className="text-base font-bold text-[#17212B] mb-2">1. Introduction</h3>
              <p className="text-[#667085]">
                <strong className="text-[#17212B]">ATITHI — THE GATEKEEPER</strong> respects your privacy and is committed to protecting your personal data.
                This policy explains what data we collect, why we collect it, and how your information is protected across
                society visitor passes, guard checkpoints, and resident interactions.
              </p>
            </section>

            <section>
              <h3 className="text-base font-bold text-[#17212B] mb-2">2. Data We Collect</h3>
              <ul className="list-disc pl-5 space-y-1.5 text-[#667085]">
                <li><strong className="text-[#17212B]">Account details:</strong> Full name, username, bcrypt-hashed credentials, and authorized role.</li>
                <li><strong className="text-[#17212B]">Flat details:</strong> Wing and flat number assigned by administration.</li>
                <li><strong className="text-[#17212B]">Visitor information:</strong> Visitor name, category, and visit destination.</li>
                <li><strong className="text-[#17212B]">Gate pass PINs:</strong> 6-digit cryptographic PINs hashed using HMAC-SHA256 digests.</li>
                <li><strong className="text-[#17212B]">Entry logs:</strong> Verified check-in and check-out timestamps at society gates.</li>
                <li><strong className="text-[#17212B]">SOS alerts:</strong> Emergency alerts with resident contact and flat details.</li>
              </ul>
            </section>

            <section>
              <h3 className="text-base font-bold text-[#17212B] mb-2">3. How We Use Your Data</h3>
              <ul className="list-disc pl-5 space-y-1.5 text-[#667085]">
                <li>To generate and verify gate passes at society security checkpoints.</li>
                <li>To log visitor arrival and departure records for residential safety.</li>
                <li>To display society-wide analytics on the administration dashboard.</li>
                <li>To alert security guards during emergencies via the SOS feature.</li>
              </ul>
            </section>

            <section>
              <h3 className="text-base font-bold text-[#17212B] mb-2">4. Data Storage and Security</h3>
              <p className="text-[#667085]">
                All records are securely stored in an authenticated society MongoDB database. Sessions are protected using
                HTTP-only cookies and CSRF double-submit protection. Passwords and PIN digests are stored exclusively as
                non-reversible cryptographic hashes.
              </p>
            </section>

            <section>
              <h3 className="text-base font-bold text-[#17212B] mb-2">5. Contact</h3>
              <p className="text-[#667085]">
                For questions about this privacy policy, please contact your society administration office.
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
