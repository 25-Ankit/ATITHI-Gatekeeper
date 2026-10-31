/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        btn: {
          primary: {
            DEFAULT: '#111827',
            hover: '#1F2937',
            active: '#0B1220',
            text: '#FFFFFF',
          },
          secondary: {
            DEFAULT: '#1E3A5F',
            hover: '#274C77',
            active: '#172E4D',
            text: '#FFFFFF',
          },
          outline: {
            DEFAULT: '#FFFFFF',
            border: '#1E3A5F',
            hover: '#F1F5F9',
            text: '#17212B',
          },
          subtle: {
            DEFAULT: '#F3F4F6',
            hover: '#E5E7EB',
            text: '#17212B',
          },
          disabled: {
            DEFAULT: '#D1D5DB',
            text: '#6B7280',
          },
        },
        theme: {
          bg: '#FFFFFF',
          secondary: '#F8FAF9',
          primaryText: '#17212B',
          secondaryText: '#667085',
          border: '#E5E7EB',
          brandGreen: '#18865C',
          hoverBg: '#F1F7F3',
          disabledText: '#98A2B3',
        },
        brand: {
          bg: '#FFFFFF',
          secondary: '#F8FAF9',
          surface: '#FFFFFF',
          card: '#FFFFFF',
          border: '#E5E7EB',
          borderLight: '#F3F4F6',
          emerald: '#18865C',
          emeraldLight: '#26A272',
          emeraldDark: '#126B49',
          softWhite: '#FFFFFF',
          muted: '#667085',
        },
      },
      boxShadow: {
        'subtle': '0 1px 3px 0 rgba(16, 24, 40, 0.05), 0 1px 2px 0 rgba(16, 24, 40, 0.03)',
        'card-hover': '0 8px 24px -4px rgba(16, 24, 40, 0.08), 0 2px 6px -1px rgba(16, 24, 40, 0.03)',
        'role-active': '0 0 0 2px #18865C, 0 8px 24px -4px rgba(24, 134, 92, 0.12)',
      },
      animation: {
        'turn-y': 'turnY 8s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite',
        'fade-in': 'fadeIn 0.4s ease-out forwards',
        'subtle-orbit': 'orbit 20s linear infinite',
      },
      keyframes: {
        turnY: {
          '0%': { transform: 'perspective(1000px) rotateY(0deg)' },
          '100%': { transform: 'perspective(1000px) rotateY(360deg)' },
        },
        orbit: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
      },
    },
  },
  plugins: [],
};
