import React from 'react';
import { Button } from './Button';

export const Container: React.FC<{ className?: string; children: React.ReactNode }> = ({
  className = '',
  children,
}) => <div className={`w-full max-w-6xl mx-auto px-5 sm:px-6 lg:px-8 ${className}`.trim()}>{children}</div>;

interface SectionProps {
  id?: string;
  className?: string;
  children: React.ReactNode;
  /** Quiet sections get the soft page background instead of white. */
  tone?: 'white' | 'muted' | 'transparent';
}

export const Section: React.FC<SectionProps> = ({ id, className = '', children, tone = 'white' }) => {
  const tones = {
    white: 'bg-white',
    muted: 'bg-[#F8FAFC]',
    transparent: 'bg-transparent',
  };
  return (
    <section id={id} className={`${tones[tone]} py-16 sm:py-20 scroll-mt-24 ${className}`.trim()}>
      {children}
    </section>
  );
};

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'center' | 'left';
  className?: string;
}

export const SectionHeading: React.FC<SectionHeadingProps> = ({
  eyebrow,
  title,
  description,
  align = 'center',
  className = '',
}) => (
  <div className={`${align === 'center' ? 'text-center mx-auto max-w-2xl' : 'text-left max-w-2xl'} ${className}`.trim()}>
    {eyebrow && (
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#4338CA] mb-3">{eyebrow}</p>
    )}
    <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[#0F172A] text-balance">
      {title}
    </h2>
    {description && (
      <p className="mt-4 text-[15px] leading-relaxed text-[#64748B]">{description}</p>
    )}
  </div>
);

interface PageHeroProps {
  eyebrow: string;
  title: React.ReactNode;
  description: string;
  children?: React.ReactNode;
}

/** Shared header block for every secondary page. */
export const PageHero: React.FC<PageHeroProps> = ({ eyebrow, title, description, children }) => (
  <div className="relative overflow-hidden bg-[#F8FAFC] border-b border-[#E2E8F0] pt-28 pb-14 sm:pt-32 sm:pb-16">
    <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#EEF2FF] blur-3xl" />
    <div className="pointer-events-none absolute -bottom-32 -left-20 h-72 w-72 rounded-full bg-[#F5F3FF] blur-3xl" />
    <Container className="relative">
      <div className="max-w-3xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#4338CA] mb-3">{eyebrow}</p>
        <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold leading-[1.1] tracking-tight text-[#0F172A] text-balance">
          {title}
        </h1>
        <p className="mt-5 text-base sm:text-lg leading-relaxed text-[#64748B] max-w-2xl">{description}</p>
        {children && <div className="mt-8">{children}</div>}
      </div>
    </Container>
  </div>
);

/** Closing call-to-action band used at the bottom of marketing pages. */
export const CtaStrip: React.FC<{ title: string; description: string; primaryLabel: string; primaryTo: string }> = ({
  title,
  description,
  primaryLabel,
  primaryTo,
}) => (
  <Section tone="white" className="pb-20">
    <Container>
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#4338CA] via-[#4338CA] to-[#7C3AED] px-6 py-12 sm:px-12 sm:py-14 text-center">
        <div className="pointer-events-none absolute inset-0 opacity-[0.18] [background:radial-gradient(circle_at_20%_20%,#fff_0%,transparent_45%),radial-gradient(circle_at_80%_0%,#fff_0%,transparent_40%)]" />
        <div className="relative">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white text-balance">{title}</h2>
          <p className="mt-3 text-sm sm:text-base text-white/80 max-w-xl mx-auto">{description}</p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button to={primaryTo} size="lg" fullWidth variant="inverse" className="sm:w-auto min-h-[50px]">
              {primaryLabel}
            </Button>
            <Button
              to="/login"
              size="lg"
              fullWidth
              variant="ghost"
              className="sm:w-auto min-h-[50px] border border-white/30 text-white hover:bg-white/10 hover:text-white"
            >
              Log In
            </Button>
          </div>
        </div>
      </div>
    </Container>
  </Section>
);
