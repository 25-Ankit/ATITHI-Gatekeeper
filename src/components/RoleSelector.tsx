import { Building2, Home, ShieldCheck, ArrowRight } from 'lucide-react';
import AtithiLogo from '@/components/brand/AtithiLogo';

export type Role = 'admin' | 'resident' | 'guard';

interface RoleSelectorProps {
  onSelect: (role: Role) => void;
  onPrivacy: () => void;
  onTerms: () => void;
  onReplayIntro?: () => void;
}

interface RoleOption {
  id: Role;
  title: string;
  desc: string;
  actionText: string;
  icon: typeof Building2;
}

const ROLES: RoleOption[] = [
  {
    id: 'admin',
    title: 'Society Admin',
    desc: 'Manage society operations, residents, security guards and visitor records.',
    actionText: 'Continue as Admin',
    icon: Building2,
  },
  {
    id: 'resident',
    title: 'Resident',
    desc: 'Pre-approve visitors, manage staff passes and stay connected with your society.',
    actionText: 'Continue as Resident',
    icon: Home,
  },
  {
    id: 'guard',
    title: 'Security Guard',
    desc: 'Verify visitor passes, manage gate entries and respond to emergency alerts.',
    actionText: 'Continue as Security Guard',
    icon: ShieldCheck,
  },
];

export default function RoleSelector({ onSelect, onPrivacy, onTerms, onReplayIntro }: RoleSelectorProps) {
  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#17212B] flex flex-col justify-between p-4 sm:p-6 lg:p-8 animate-fade-in">
      {/* Top Header */}
      <header className="max-w-6xl w-full mx-auto flex items-center justify-between py-2">
        <AtithiLogo
          size="md"
          theme="light"
          onClick={onReplayIntro}
          className="hover:opacity-90 transition-opacity"
        />
        <span className="text-[11px] font-mono uppercase tracking-wider text-[#667085] hidden sm:inline">
          Official Access Portal
        </span>
      </header>

      {/* Main Content Area */}
      <main className="max-w-5xl w-full mx-auto my-auto py-10 sm:py-16">
        {/* Editorial Heading */}
        <div className="text-center max-w-xl mx-auto mb-10 sm:mb-14">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#17212B]">
            Welcome to ATITHI
          </h1>
          <p className="text-base text-[#667085] mt-2 font-normal">
            Select your role to continue.
          </p>
        </div>

        {/* Three Clean Role Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {ROLES.map((role) => {
            const Icon = role.icon;
            return (
              <button
                key={role.id}
                onClick={() => onSelect(role.id)}
                className="group relative flex flex-col justify-between text-left p-6 sm:p-7 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#1E3A5F] hover:bg-[#F1F5F9] transition-all duration-200 cursor-pointer shadow-subtle hover:shadow-card-hover focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
              >
                <div>
                  {/* Role Icon */}
                  <div className="w-12 h-12 rounded-xl bg-[#F8FAF9] border border-[#E5E7EB] group-hover:border-[#1E3A5F]/30 flex items-center justify-center text-[#1E3A5F] mb-5 transition-colors">
                    <Icon className="w-6 h-6 stroke-[1.8]" />
                  </div>

                  {/* Title & Description */}
                  <h2 className="text-lg font-bold text-[#17212B] group-hover:text-[#1E3A5F] transition-colors mb-2">
                    {role.title}
                  </h2>
                  <p className="text-sm text-[#667085] leading-relaxed">
                    {role.desc}
                  </p>
                </div>

                {/* Bottom Action Callout */}
                <div className="mt-8 pt-4 border-t border-[#E5E7EB] group-hover:border-[#1E3A5F]/20 flex items-center justify-between text-xs font-semibold text-[#1E3A5F]">
                  <span>{role.actionText}</span>
                  <ArrowRight className="w-4 h-4 text-[#1E3A5F] group-hover:translate-x-1 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-6xl w-full mx-auto pt-6 pb-2 border-t border-[#E5E7EB] text-center space-y-3">
        <p className="text-xs text-[#98A2B3]">
          Accounts are provisioned and allotted by your society administrator.
        </p>

        <div className="flex items-center justify-center gap-4 text-xs text-[#667085]">
          <button
            onClick={onPrivacy}
            className="hover:text-[#1E3A5F] underline underline-offset-2 transition-colors cursor-pointer"
          >
            Privacy Policy
          </button>
          <span className="text-[#E5E7EB]">•</span>
          <button
            onClick={onTerms}
            className="hover:text-[#1E3A5F] underline underline-offset-2 transition-colors cursor-pointer"
          >
            Terms &amp; Conditions
          </button>
        </div>

        <p className="text-[11px] text-[#98A2B3]">
          &copy; {new Date().getFullYear()} ATITHI — THE GATEKEEPER &bull; Your Society. Your Security. Your Control.
        </p>
      </footer>
    </div>
  );
}
