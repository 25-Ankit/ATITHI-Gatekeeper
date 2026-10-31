export interface AtithiLogoProps {
  variant?: 'full' | 'icon' | 'wordmark';
  theme?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  rotating?: boolean;
  className?: string;
  onClick?: () => void;
}

export function AtithiIcon({
  size = 'md',
  theme = 'light',
  rotating = false,
  className = '',
}: {
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  theme?: 'light' | 'dark';
  rotating?: boolean;
  className?: string;
}) {
  const dimension = {
    sm: 'w-7 h-7',
    md: 'w-10 h-10',
    lg: 'w-14 h-14',
    xl: 'w-20 h-20',
    '2xl': 'w-28 h-28 sm:w-32 sm:h-32',
  }[size];

  const isLight = theme === 'light';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${dimension} ${
        rotating ? 'animate-turn-y-smooth' : ''
      } ${className}`}
      style={{ perspective: 1000 }}
    >
      <svg viewBox="0 0 100 100" fill="none" className="w-full h-full drop-shadow-sm select-none">
        <defs>
          <linearGradient id="shieldGradLight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#18865C" />
            <stop offset="100%" stopColor="#126B49" />
          </linearGradient>
        </defs>

        {/* Outer Protective Shield */}
        <path
          d="M50 6 L86 20 C86 55 67 82 50 93 C33 82 14 55 14 20 Z"
          fill={isLight ? '#FFFFFF' : '#08111F'}
          stroke="url(#shieldGradLight)"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />

        {/* Inner Contour */}
        <path
          d="M50 13 L80 25 C80 52 64 76 50 85 C36 76 20 52 20 25 Z"
          fill={isLight ? '#F8FAF9' : '#101B2D'}
          stroke="#18865C"
          strokeWidth="1"
          strokeOpacity={isLight ? '0.25' : '0.45'}
        />

        {/* Architectural Portal Pylons ('A' shape gateway columns) */}
        <path d="M32 66 L37 34 L43 34 L38 66 Z" fill={isLight ? '#17212B' : '#F8FAFC'} />
        <path d="M68 66 L63 34 L57 34 L62 66 Z" fill={isLight ? '#17212B' : '#F8FAFC'} />

        {/* Gateway Lintel */}
        <path d="M34 34 L66 34 L63 28 L37 28 Z" fill="#18865C" />

        {/* Keystone Apex */}
        <polygon points="50,18 43,26 57,26" fill="#18865C" />

        {/* Arch crossbar */}
        <rect x="37" y="46" width="26" height="4" rx="2" fill={isLight ? '#17212B' : '#F8FAFC'} />

        {/* Central Keyhole / Diamond Nexus Beacon */}
        <polygon points="50,51 55,57 50,63 45,57" fill="#18865C" />

        {/* Foundation */}
        <path d="M28 69 L72 69 L69 72 L31 72 Z" fill="#18865C" fillOpacity="0.85" />
      </svg>
    </div>
  );
}

export default function AtithiLogo({
  variant = 'full',
  theme = 'light',
  size = 'md',
  rotating = false,
  className = '',
  onClick,
}: AtithiLogoProps) {
  const isLight = theme === 'light';

  const titleSizes = {
    sm: 'text-base tracking-[0.14em]',
    md: 'text-xl tracking-[0.16em]',
    lg: 'text-2xl tracking-[0.18em]',
    xl: 'text-3xl tracking-[0.2em]',
    '2xl': 'text-4xl sm:text-5xl tracking-[0.22em]',
  }[size];

  const descriptorSizes = {
    sm: 'text-[8.5px] tracking-[0.28em]',
    md: 'text-[10px] tracking-[0.32em]',
    lg: 'text-xs tracking-[0.36em]',
    xl: 'text-sm tracking-[0.38em]',
    '2xl': 'text-sm sm:text-base tracking-[0.4em]',
  }[size];

  return (
    <div
      onClick={onClick}
      className={`inline-flex items-center gap-3 select-none ${onClick ? 'cursor-pointer' : ''} ${className}`}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      {variant !== 'wordmark' && <AtithiIcon size={size} theme={theme} rotating={rotating} />}

      {variant !== 'icon' && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-2">
            <span
              className={`font-black font-sans uppercase ${titleSizes} ${
                isLight ? 'text-[#17212B]' : 'text-slate-50'
              }`}
            >
              ATITHI
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#18865C] shrink-0" />
          </div>
          <span
            className={`font-bold font-sans uppercase mt-1 ${descriptorSizes} ${
              isLight ? 'text-[#18865C]' : 'text-emerald-400'
            }`}
          >
            THE GATEKEEPER
          </span>
        </div>
      )}
    </div>
  );
}
