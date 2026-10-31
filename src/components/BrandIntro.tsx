import { useState, useEffect, useCallback } from 'react';
import { AtithiIcon } from '@/components/brand/AtithiLogo';

interface BrandIntroProps {
  onEnter: () => void;
}

export default function BrandIntro({ onEnter }: BrandIntroProps) {
  const [isExiting, setIsExiting] = useState(false);

  const handleActivate = useCallback(() => {
    if (isExiting) return;
    setIsExiting(true);
    // Smooth transition fade of 380ms before role selection opens
    setTimeout(() => {
      onEnter();
    }, 380);
  }, [isExiting, onEnter]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault();
        handleActivate();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleActivate]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Welcome to ATITHI — THE GATEKEEPER. Click anywhere or press Enter to continue to role selection."
      onClick={handleActivate}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleActivate();
        }
      }}
      className={`fixed inset-0 z-50 bg-[#FFFFFF] flex flex-col items-center justify-center p-6 cursor-pointer select-none transition-opacity duration-400 ease-out focus:outline-none focus:ring-4 focus:ring-[#1E3A5F]/20 ${
        isExiting ? 'opacity-0 scale-[0.99] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Central composition */}
      <div className="flex flex-col items-center text-center animate-fade-in max-w-sm w-full">
        {/* Subtle architectural hairline orbit ring surrounding rotating emblem */}
        <div className="relative flex items-center justify-center mb-8">
          <div className="absolute w-36 h-36 sm:w-44 sm:h-44 rounded-full border border-[#E5E7EB] pointer-events-none" />
          <div className="absolute w-44 h-44 sm:w-52 sm:h-52 rounded-full border border-[#F3F4F6] border-dashed pointer-events-none" />

          {/* Rotating Emblem */}
          <div className="relative z-10 p-4">
            <AtithiIcon size="2xl" theme="light" rotating={true} />
          </div>
        </div>

        {/* Brand Wordmark & Descriptor */}
        <div className="space-y-2">
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-3xl sm:text-4xl font-black font-sans uppercase tracking-[0.22em] text-[#17212B] leading-none">
              ATITHI
            </h1>
            <span className="w-2 h-2 rounded-full bg-[#1E3A5F] shrink-0" />
          </div>

          <p className="text-xs sm:text-sm font-bold font-sans uppercase tracking-[0.38em] text-[#1E3A5F]">
            THE GATEKEEPER
          </p>
        </div>

        {/* Tagline */}
        <p className="text-xs text-[#667085] font-medium tracking-wide mt-6">
          Your Society. Your Security. Your Control.
        </p>

        {/* Subtle Entry Instruction */}
        <div className="mt-12 flex items-center gap-2 text-[11px] font-medium text-[#98A2B3] tracking-wider uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-[#1E3A5F] opacity-75 animate-ping" />
          <span>Click anywhere to enter</span>
        </div>
      </div>
    </div>
  );
}
