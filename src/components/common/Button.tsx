import React, { forwardRef } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'subtle';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary: 'bg-[#111827] text-white hover:bg-[#1F2937] active:bg-[#0B1220] disabled:bg-[#D1D5DB] disabled:text-[#6B7280]',
  secondary: 'bg-[#1E3A5F] text-white hover:bg-[#274C77] active:bg-[#172E4D] disabled:bg-[#D1D5DB] disabled:text-[#6B7280]',
  outline: 'bg-white border border-[#1E3A5F] text-[#17212B] hover:bg-[#F1F5F9] active:bg-[#E2E8F0] disabled:bg-[#D1D5DB] disabled:border-transparent disabled:text-[#6B7280]',
  subtle: 'bg-[#F3F4F6] text-[#17212B] hover:bg-[#E5E7EB] active:bg-[#D1D5DB] disabled:bg-[#D1D5DB] disabled:text-[#6B7280]',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs font-semibold rounded-lg',
  md: 'px-4 py-2 text-sm font-semibold rounded-lg',
  lg: 'px-5 py-2.5 text-base font-semibold rounded-xl',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', fullWidth = false, className = '', children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled}
        className={`inline-flex items-center justify-center gap-2 font-medium transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed ${
          variantStyles[variant]
        } ${sizeStyles[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
