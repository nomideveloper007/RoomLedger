import React from 'react';
import { Link } from '../../lib/router';

type Variant = 'primary' | 'secondary' | 'ghost' | 'soft' | 'inverse';
type Size = 'sm' | 'md' | 'lg';

interface BaseProps {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
  className?: string;
  children: React.ReactNode;
}

interface ButtonAsButton extends BaseProps, Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, keyof BaseProps> {
  to?: undefined;
  href?: undefined;
}

interface ButtonAsLink extends BaseProps, Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof BaseProps> {
  to: string;
  href?: undefined;
}

interface ButtonAsExternal extends BaseProps, Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof BaseProps> {
  href: string;
  to?: undefined;
}

export type ButtonProps = ButtonAsButton | ButtonAsLink | ButtonAsExternal;

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-[#4338CA] text-white hover:bg-[#3730A3] shadow-[0_10px_30px_-12px_rgba(67,56,202,0.65)] focus-visible:ring-[#4338CA]',
  secondary:
    'bg-white text-[#0F172A] border border-[#E2E8F0] hover:border-[#CBD5E1] hover:bg-[#F8FAFC] shadow-sm focus-visible:ring-[#4338CA]',
  ghost: 'text-[#334155] hover:text-[#0F172A] hover:bg-[#F1F5F9] focus-visible:ring-[#4338CA]',
  soft: 'bg-[#EEF2FF] text-[#4338CA] hover:bg-[#E0E7FF] focus-visible:ring-[#4338CA]',
  inverse: 'bg-white text-[#4338CA] hover:bg-[#EEF2FF] shadow-sm focus-visible:ring-white',
};

const SIZES: Record<Size, string> = {
  sm: 'px-4 py-2 text-sm rounded-lg min-h-[38px]',
  md: 'px-5 py-2.5 text-sm rounded-xl min-h-[44px]',
  lg: 'px-6 py-3.5 text-base rounded-xl min-h-[52px]',
};

const BASE =
  'inline-flex items-center justify-center gap-2 font-semibold tracking-tight transition-all duration-200 ease-out cursor-pointer select-none ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none';

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  fullWidth,
  className = '',
  children,
  ...rest
}) => {
  const classes = `${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${fullWidth ? 'w-full' : ''} ${className}`.trim();

  if ('to' in rest && rest.to) {
    const { to, ...anchorProps } = rest as ButtonAsLink;
    return (
      <Link to={to} className={classes} {...anchorProps}>
        {children}
      </Link>
    );
  }

  if ('href' in rest && rest.href) {
    const { href, ...anchorProps } = rest as ButtonAsExternal;
    return (
      <a href={href} className={classes} {...anchorProps}>
        {children}
      </a>
    );
  }

  const buttonProps = rest as Omit<ButtonAsButton, keyof BaseProps>;
  return (
    <button className={classes} {...buttonProps}>
      {children}
    </button>
  );
};
