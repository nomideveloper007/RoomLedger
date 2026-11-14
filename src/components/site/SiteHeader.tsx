import React, { useEffect, useState } from 'react';
import { Wallet, Menu, X, ArrowRight } from 'lucide-react';
import { Link, useRouter } from '../../lib/router';
import { useRoom } from '../../context/RoomContext';
import { NAV_LINKS, SITE_HOME } from './content';
import { Button } from '../ui/Button';
import { Container } from '../ui/Layout';

export const BrandMark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span
    className={`inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-[#4338CA] to-[#7C3AED] text-white shadow-[0_8px_20px_-10px_rgba(67,56,202,0.8)] ${className}`.trim()}
  >
    <Wallet className="w-[55%] h-[55%]" strokeWidth={2.2} />
  </span>
);

export const SiteHeader: React.FC = () => {
  const { path } = useRouter();
  const { isAuthenticated } = useRoom();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [path]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const isActive = (to: string) =>
    to === SITE_HOME
      ? path === SITE_HOME || path === '/'
      : path === to || path.startsWith(`${to}/`);

  return (
    <>
    <header
      className={`fixed inset-x-0 top-0 z-50 pt-[var(--safe-top)] transition-all duration-300 ${
        scrolled ? 'bg-white/85 backdrop-blur-xl border-b border-[#E2E8F0] shadow-[0_1px_0_rgba(15,23,42,0.03)]' : 'bg-white/60 backdrop-blur-md border-b border-transparent'
      }`}
    >
      <Container>
        <div className="flex h-16 sm:h-[72px] items-center justify-between gap-4">
          <Link to={SITE_HOME} className="flex items-center gap-2.5 shrink-0" aria-label="RoomLedger website home">
            <BrandMark className="w-9 h-9" />
            <span className="text-[17px] font-extrabold tracking-tight text-[#0F172A]">RoomLedger</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive(link.to)
                    ? 'text-[#4338CA] bg-[#EEF2FF]'
                    : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
                }`}
                aria-current={isActive(link.to) ? 'page' : undefined}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2">
            {isAuthenticated ? (
              <Button to="/" size="md">
                Open Dashboard
                <ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <>
                <Button to="/login" variant="ghost" size="md">
                  Log In
                </Button>
                <Button to="/signup" size="md">
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </Container>

    </header>

      {/* Mobile menu: a full-screen sheet rendered outside the header, so page content
          can never paint over it and no header-height offset is involved. */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-[70] bg-white flex flex-col pt-[var(--safe-top)] pb-[var(--safe-bottom)]">
          <div className="flex h-16 items-center justify-between gap-4 px-5 border-b border-[#E2E8F0] shrink-0">
            <Link
              to={SITE_HOME}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5"
              aria-label="RoomLedger website home"
            >
              <BrandMark className="w-9 h-9" />
              <span className="text-[17px] font-extrabold tracking-tight text-[#0F172A]">RoomLedger</span>
            </Link>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-6 flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                className={`flex items-center justify-between px-4 py-3.5 rounded-xl text-[15px] font-semibold transition-colors ${
                  isActive(link.to)
                    ? 'bg-[#EEF2FF] text-[#4338CA]'
                    : 'text-[#334155] hover:bg-[#F8FAFC]'
                }`}
              >
                {link.label}
                <ArrowRight className="w-4 h-4 opacity-40" />
              </Link>
            ))}

            <div className="mt-4 pt-4 border-t border-[#E2E8F0] flex flex-col gap-2.5">
              {isAuthenticated ? (
                <Button to="/" size="lg" fullWidth onClick={() => setOpen(false)}>
                  Open Dashboard
                </Button>
              ) : (
                <>
                  <Button to="/signup" size="lg" fullWidth onClick={() => setOpen(false)}>
                    Get Started Free
                  </Button>
                  <Button to="/login" size="lg" variant="secondary" fullWidth onClick={() => setOpen(false)}>
                    Log In
                  </Button>
                </>
              )}
            </div>

            <p className="mt-auto pt-8 text-center text-[11px] text-[#94A3B8]">
              Shared Expenses. Clear Accounts. No Confusion.
            </p>
          </div>
        </div>
      )}
    </>
  );
};
